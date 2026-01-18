import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import pool from './db';
import amqp from 'amqplib';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3003;
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3001';
const DRIVER_SERVICE_URL = process.env.DRIVER_SERVICE_URL || 'http://localhost:3002';
const LOCATION_SERVICE_URL = process.env.LOCATION_SERVICE_URL || 'http://localhost:3004';
const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';
const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL || 'http://localhost:3005';

// Middleware
app.use(cors());
app.use(express.json());

// RabbitMQ connection
let channel: any = null;
(async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost:5672');
    channel = await connection.createChannel();
    await channel.assertQueue('ride.created', { durable: true });
    await channel.assertQueue('ride.accepted', { durable: true });
    await channel.assertQueue('ride.completed', { durable: true });
    await channel.assertQueue('ride.cancelled', { durable: true });
    console.log('RabbitMQ connected');
  } catch (err) {
    console.error('RabbitMQ connection error:', err);
  }
})();

// Helper function to calculate fare
function calculateFare(distance: number): number {
  const baseFare = 2.5;
  const perKmRate = 1.5;
  return baseFare + (distance * perKmRate);
}

// Helper function to calculate distance (Haversine formula)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'ride-service' });
});

// Create ride request
app.post('/api/rides', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    // Verify user
    const userResponse = await axios.get(`${USER_SERVICE_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const user = userResponse.data.data;
    if (user.role !== 'rider') {
      return res.status(403).json({ success: false, error: 'Only riders can request rides' });
    }

    const { pickupLocation, dropoffLocation } = req.body;

    if (!pickupLocation || !dropoffLocation || !pickupLocation.latitude || !pickupLocation.longitude ||
        !dropoffLocation.latitude || !dropoffLocation.longitude) {
      return res.status(400).json({ success: false, error: 'Invalid location data' });
    }

    // Calculate distance
    const distance = calculateDistance(
      pickupLocation.latitude,
      pickupLocation.longitude,
      dropoffLocation.latitude,
      dropoffLocation.longitude
    );

    // Calculate fare
    const fare = calculateFare(distance);

    const rideId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Create ride
    await pool.query(
      `INSERT INTO rides (id, rider_id, pickup_latitude, pickup_longitude, pickup_address,
        dropoff_latitude, dropoff_longitude, dropoff_address, status, fare, distance)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        rideId,
        user.id,
        pickupLocation.latitude,
        pickupLocation.longitude,
        pickupLocation.address || null,
        dropoffLocation.latitude,
        dropoffLocation.longitude,
        dropoffLocation.address || null,
        'pending',
        fare,
        distance,
      ]
    );

    // Find nearby drivers via location service
    let matchedDriver: any = null;
    try {
      const locationResponse = await axios.post(
        `${LOCATION_SERVICE_URL}/api/locations/nearby-drivers`,
        {
          latitude: pickupLocation.latitude,
          longitude: pickupLocation.longitude,
          radius: 5, // 5km radius
        }
      );

      const nearbyDrivers = locationResponse.data.data || [];

      // Get available drivers
      const driverResponse = await axios.get(`${DRIVER_SERVICE_URL}/api/drivers/available`);
      const availableDrivers = driverResponse.data.data || [];

      // Match driver (simple: first available nearby driver)
      matchedDriver = nearbyDrivers.find((d: any) =>
        availableDrivers.some((ad: any) => ad.id === d.driverId)
      );

      if (matchedDriver) {
        // Assign driver
        await pool.query(
          'UPDATE rides SET driver_id = $1, status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
          [matchedDriver.driverId, 'accepted', rideId]
        );

        // Notify driver
        if (channel) {
          channel.sendToQueue('ride.created', Buffer.from(JSON.stringify({
            rideId,
            driverId: matchedDriver.driverId,
            riderId: user.id,
          })));
        }

        try {
          await axios.post(`${NOTIFICATION_SERVICE_URL}/api/notifications`, {
            userId: matchedDriver.driverId,
            type: 'push',
            title: 'New Ride Request',
            message: `You have a new ride request from ${user.name}`,
          });
        } catch (err) {
          console.error('Notification error:', err);
        }
      }
    } catch (err) {
      console.error('Driver matching error:', err);
    }

    // Publish event
    if (channel) {
      channel.sendToQueue('ride.created', Buffer.from(JSON.stringify({
        rideId,
        riderId: user.id,
      })));
    }

    // Broadcast ride request to all online drivers via location service WebSocket
    // Only if no driver was auto-matched
    if (!matchedDriver) {
      try {
        const rideData = {
          id: rideId,
          riderId: user.id,
          pickupLatitude: pickupLocation.latitude,
          pickupLongitude: pickupLocation.longitude,
          dropoffLatitude: dropoffLocation.latitude,
          dropoffLongitude: dropoffLocation.longitude,
          fare,
          distance,
          status: 'pending',
        };
        // Send to location service to broadcast via WebSocket
        await axios.post(`${LOCATION_SERVICE_URL}/api/locations/broadcast-ride`, rideData);
      } catch (err) {
        console.error('Broadcast ride request error:', err);
      }
    }

    const result = await pool.query('SELECT * FROM rides WHERE id = $1', [rideId]);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Create ride error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Accept ride (driver)
app.post('/api/rides/:id/accept', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const userResponse = await axios.get(`${USER_SERVICE_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const user = userResponse.data.data;
    const { id } = req.params;

    // Get driver
    const driverResponse = await axios.get(`${DRIVER_SERVICE_URL}/api/drivers/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const driver = driverResponse.data.data;

    // Update ride
    const result = await pool.query(
      'UPDATE rides SET driver_id = $1, status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND status = $4 RETURNING *',
      [driver.id, 'accepted', id, 'pending']
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Ride not found or already assigned' });
    }

    // Update driver status to busy
    await axios.patch(
      `${DRIVER_SERVICE_URL}/api/drivers/me/status`,
      { status: 'busy' },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    // Publish event
    if (channel) {
      channel.sendToQueue('ride.accepted', Buffer.from(JSON.stringify({
        rideId: id,
        driverId: driver.id,
        riderId: result.rows[0].rider_id,
      })));
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Accept ride error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Start ride
app.post('/api/rides/:id/start', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const { id } = req.params;

    const result = await pool.query(
      'UPDATE rides SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND status = $3 RETURNING *',
      ['in-progress', id, 'accepted']
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Ride not found or invalid status' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Start ride error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Complete ride
app.post('/api/rides/:id/complete', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const { id } = req.params;
    const { duration } = req.body;

    const result = await pool.query(
      'UPDATE rides SET status = $1, duration = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND status = $4 RETURNING *',
      ['completed', duration || null, id, 'in-progress']
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Ride not found or invalid status' });
    }

    const ride = result.rows[0];

    // Update driver status back to online
    try {
      await axios.patch(
        `${DRIVER_SERVICE_URL}/api/drivers/me/status`,
        { status: 'online' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.error('Update driver status error:', err);
    }

    // Process payment
    try {
      await axios.post(`${PAYMENT_SERVICE_URL}/api/payments`, {
        rideId: id,
        userId: ride.rider_id,
        amount: ride.fare,
      });
    } catch (err) {
      console.error('Payment processing error:', err);
    }

    // Publish event
    if (channel) {
      channel.sendToQueue('ride.completed', Buffer.from(JSON.stringify({
        rideId: id,
        riderId: ride.rider_id,
        driverId: ride.driver_id,
        fare: ride.fare,
      })));
    }

    res.json({ success: true, data: ride });
  } catch (error: any) {
    console.error('Complete ride error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Cancel ride
app.post('/api/rides/:id/cancel', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const { id } = req.params;

    const result = await pool.query(
      'UPDATE rides SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND status IN ($3, $4) RETURNING *',
      ['cancelled', id, 'pending', 'accepted']
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Ride not found or cannot be cancelled' });
    }

    // If driver was assigned, set them back to online
    if (result.rows[0].driver_id) {
      try {
        const driverResponse = await axios.get(`${DRIVER_SERVICE_URL}/api/drivers/${result.rows[0].driver_id}`);
        if (driverResponse.data.success) {
          // Note: This would need driver's token, simplified for now
        }
      } catch (err) {
        console.error('Update driver status error:', err);
      }
    }

    // Publish event
    if (channel) {
      channel.sendToQueue('ride.cancelled', Buffer.from(JSON.stringify({
        rideId: id,
        riderId: result.rows[0].rider_id,
        driverId: result.rows[0].driver_id,
      })));
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Cancel ride error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get ride by ID
app.get('/api/rides/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM rides WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Ride not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Get ride error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get user's ride history
app.get('/api/rides', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const userResponse = await axios.get(`${USER_SERVICE_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const user = userResponse.data.data;
    const { limit = 50, offset = 0, status, role } = req.query;

    let query = '';
    let params: any[] = [];

    if (role === 'driver') {
      // For drivers, get pending rides (rides without a driver)
      if (status === 'pending') {
        query = 'SELECT * FROM rides WHERE driver_id IS NULL AND status = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3';
        params = ['pending', parseInt(limit as string) || 50, parseInt(offset as string) || 0];
      } else {
        // Get driver's assigned rides
        const driverResponse = await axios.get(`${DRIVER_SERVICE_URL}/api/drivers/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const driver = driverResponse.data.data;
        query = 'SELECT * FROM rides WHERE driver_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3';
        params = [driver.id, parseInt(limit as string) || 50, parseInt(offset as string) || 0];
      }
    } else {
      // For riders, get their ride history
      query = 'SELECT * FROM rides WHERE rider_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3';
      params = [user.id, parseInt(limit as string) || 50, parseInt(offset as string) || 0];
    }

    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    console.error('Get ride history error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Ride Service running on port ${PORT}`);
});

