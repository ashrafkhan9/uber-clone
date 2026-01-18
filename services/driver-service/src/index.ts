import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import pool from './db';
import amqp from 'amqplib';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3001';

// Middleware
app.use(cors());
app.use(express.json());

// RabbitMQ connection
let channel: any = null;
(async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost:5672');
    channel = await connection.createChannel();
    await channel.assertQueue('driver.created', { durable: true });
    await channel.assertQueue('driver.status.changed', { durable: true });
    console.log('RabbitMQ connected');
  } catch (err) {
    console.error('RabbitMQ connection error:', err);
  }
})();

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'driver-service' });
});

// Register driver
app.post('/api/drivers', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    // Verify user exists and is a driver
    const userResponse = await axios.get(`${USER_SERVICE_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const user = userResponse.data.data;
    if (user.role !== 'driver') {
      return res.status(403).json({ success: false, error: 'User must have driver role' });
    }

    const { licenseNumber, vehicleType, vehicleModel, vehiclePlate } = req.body;

    if (!licenseNumber || !vehicleType || !vehicleModel || !vehiclePlate) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    // Check if driver already exists
    const existing = await pool.query('SELECT id FROM drivers WHERE user_id = $1', [user.id]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ success: false, error: 'Driver profile already exists' });
    }

    // Check if license number is already taken
    const licenseCheck = await pool.query('SELECT id FROM drivers WHERE license_number = $1', [licenseNumber]);
    if (licenseCheck.rows.length > 0) {
      return res.status(409).json({ success: false, error: 'License number already registered' });
    }

    const driverId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    await pool.query(
      'INSERT INTO drivers (id, user_id, license_number, vehicle_type, vehicle_model, vehicle_plate, status, is_verified) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
      [driverId, user.id, licenseNumber, vehicleType, vehicleModel, vehiclePlate, 'offline', false]
    );

    // Publish event
    if (channel) {
      channel.sendToQueue('driver.created', Buffer.from(JSON.stringify({ driverId, userId: user.id })));
    }

    const result = await pool.query('SELECT * FROM drivers WHERE id = $1', [driverId]);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Register driver error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get driver profile
app.get('/api/drivers/me', async (req, res) => {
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

    const result = await pool.query('SELECT * FROM drivers WHERE user_id = $1', [user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Driver profile not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Get driver error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Update driver status
app.patch('/api/drivers/me/status', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const { status } = req.body;
    if (!['online', 'offline', 'busy'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    const userResponse = await axios.get(`${USER_SERVICE_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const user = userResponse.data.data;

    await pool.query(
      'UPDATE drivers SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
      [status, user.id]
    );

    // Publish event
    if (channel) {
      channel.sendToQueue('driver.status.changed', Buffer.from(JSON.stringify({
        userId: user.id,
        status,
      })));
    }

    res.json({ success: true, message: 'Status updated' });
  } catch (error: any) {
    console.error('Update status error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get available drivers
app.get('/api/drivers/available', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM drivers WHERE status = $1 AND is_verified = $2',
      ['online', true]
    );

    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    console.error('Get available drivers error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get driver by ID
app.get('/api/drivers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM drivers WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Driver not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Get driver by ID error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Verify driver (admin function - simplified)
app.patch('/api/drivers/:id/verify', async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      'UPDATE drivers SET is_verified = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [true, id]
    );

    res.json({ success: true, message: 'Driver verified' });
  } catch (error: any) {
    console.error('Verify driver error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Update driver profile
app.put('/api/drivers/me', async (req, res) => {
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
    const { vehicleType, vehicleModel, vehiclePlate } = req.body;

    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (vehicleType) {
      updates.push(`vehicle_type = $${paramCount++}`);
      values.push(vehicleType);
    }
    if (vehicleModel) {
      updates.push(`vehicle_model = $${paramCount++}`);
      values.push(vehicleModel);
    }
    if (vehiclePlate) {
      updates.push(`vehicle_plate = $${paramCount++}`);
      values.push(vehiclePlate);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(user.id);

    await pool.query(
      `UPDATE drivers SET ${updates.join(', ')} WHERE user_id = $${paramCount}`,
      values
    );

    res.json({ success: true, message: 'Profile updated' });
  } catch (error: any) {
    console.error('Update driver profile error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Driver Service running on port ${PORT}`);
});

