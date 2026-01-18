import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { connectDB, getDB } from './db';
import { createClient } from 'redis';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 3004;
const DRIVER_SERVICE_URL = process.env.DRIVER_SERVICE_URL || 'http://localhost:3002';

// Middleware
app.use(cors());
app.use(express.json());

// Redis client for caching
let redisClient: any = null;
(async () => {
  try {
    redisClient = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
    await redisClient.connect();
    console.log('Redis connected');
  } catch (err) {
    console.error('Redis connection error:', err);
  }
})();

// Connect to MongoDB
connectDB().catch(console.error);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'location-service' });
});

// Update driver location
app.post('/api/locations/driver', async (req, res) => {
  try {
    const { driverId, latitude, longitude } = req.body;

    if (!driverId || latitude === undefined || longitude === undefined) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const db = getDB();
    const locationsCollection = db.collection('locations');

    // Update or insert location
    await locationsCollection.updateOne(
      { driverId },
      {
        $set: {
          driverId,
          location: {
            type: 'Point',
            coordinates: [longitude, latitude], // MongoDB uses [longitude, latitude]
          },
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    // Cache location
    if (redisClient) {
      await redisClient.setEx(
        `location:${driverId}`,
        60,
        JSON.stringify({ latitude, longitude })
      );
    }

    // Emit to connected clients
    io.emit('location-update', { driverId, latitude, longitude });

    res.json({ success: true, message: 'Location updated' });
  } catch (error: any) {
    console.error('Update location error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get driver location
app.get('/api/locations/driver/:driverId', async (req, res) => {
  try {
    const { driverId } = req.params;

    // Try cache first
    if (redisClient) {
      const cached = await redisClient.get(`location:${driverId}`);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached) });
      }
    }

    const db = getDB();
    const locationsCollection = db.collection('locations');
    const location = await locationsCollection.findOne({ driverId });

    if (!location || !location.location) {
      return res.status(404).json({ success: false, error: 'Location not found' });
    }

    const data = {
      driverId,
      latitude: location.location.coordinates[1],
      longitude: location.location.coordinates[0],
    };

    res.json({ success: true, data });
  } catch (error: any) {
    console.error('Get location error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Broadcast ride request to all online drivers (called by ride service)
app.post('/api/locations/broadcast-ride', async (req, res) => {
  try {
    const rideData = req.body;
    io.emit('ride-request', rideData);
    console.log('Broadcasted ride request to all drivers:', rideData);
    res.json({ success: true, message: 'Ride request broadcasted' });
  } catch (error: any) {
    console.error('Broadcast ride error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Find nearby drivers
app.post('/api/locations/nearby-drivers', async (req, res) => {
  try {
    const { latitude, longitude, radius = 5 } = req.body;

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ success: false, error: 'Missing location data' });
    }

    const db = getDB();
    const locationsCollection = db.collection('locations');

    // Geospatial query to find drivers within radius (in km)
    const nearbyDrivers = await locationsCollection.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: radius * 1000, // Convert km to meters
        },
      },
    }).toArray();

    // Get driver details from driver service
    const driversWithDetails = await Promise.all(
      nearbyDrivers.map(async (driver: any) => {
        try {
          const driverResponse = await axios.get(
            `${DRIVER_SERVICE_URL}/api/drivers/${driver.driverId}`
          );
          if (driverResponse.data.success) {
            return {
              driverId: driver.driverId,
              latitude: driver.location.coordinates[1],
              longitude: driver.location.coordinates[0],
              ...driverResponse.data.data,
            };
          }
        } catch (err) {
          console.error(`Error fetching driver ${driver.driverId}:`, err);
        }
        return null;
      })
    );

    const validDrivers = driversWithDetails.filter((d: any) => d !== null);

    res.json({ success: true, data: validDrivers });
  } catch (error: any) {
    console.error('Find nearby drivers error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Join room for specific ride
  socket.on('join-ride', (rideId: string) => {
    socket.join(`ride:${rideId}`);
    console.log(`Socket ${socket.id} joined ride ${rideId}`);
  });

  // Leave ride room
  socket.on('leave-ride', (rideId: string) => {
    socket.leave(`ride:${rideId}`);
    console.log(`Socket ${socket.id} left ride ${rideId}`);
  });

  // Handle location updates from drivers
  socket.on('location-update', async (data: { driverId: string; latitude: number; longitude: number }) => {
    try {
      const db = getDB();
      const locationsCollection = db.collection('locations');

      await locationsCollection.updateOne(
        { driverId: data.driverId },
        {
          $set: {
            driverId: data.driverId,
            location: {
              type: 'Point',
              coordinates: [data.longitude, data.latitude],
            },
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      );

      // Broadcast to all clients
      io.emit('location-update', data);
    } catch (error) {
      console.error('WebSocket location update error:', error);
    }
  });

  // Join driver room when driver goes online
  socket.on('join-driver', (driverId: string) => {
    socket.join(`driver:${driverId}`);
    console.log(`Socket ${socket.id} joined driver room ${driverId}`);
  });

  // Leave driver room
  socket.on('leave-driver', (driverId: string) => {
    socket.leave(`driver:${driverId}`);
    console.log(`Socket ${socket.id} left driver room ${driverId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});


httpServer.listen(PORT, () => {
  console.log(`Location Service running on port ${PORT}`);
});

