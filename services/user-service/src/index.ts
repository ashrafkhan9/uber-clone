import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import pool from './db';
import { createClient } from 'redis';
import amqp from 'amqplib';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware
app.use(cors());
app.use(express.json());

// Redis client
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

// RabbitMQ connection
let channel: any = null;
(async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost:5672');
    channel = await connection.createChannel();
    await channel.assertQueue('user.created', { durable: true });
    console.log('RabbitMQ connected');
  } catch (err) {
    console.error('RabbitMQ connection error:', err);
  }
})();

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'user-service' });
});

// Register
app.post('/api/users/auth/register', async (req, res) => {
  try {
    const { email, password, name, phone, role } = req.body;

    if (!email || !password || !name || !phone) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(409).json({ success: false, error: 'User already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Generate user ID
    const userId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Insert user
    await pool.query(
      'INSERT INTO users (id, email, name, phone, password_hash, role) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, email, name, phone, passwordHash, role || 'rider']
    );

    // Publish event
    if (channel) {
      channel.sendToQueue('user.created', Buffer.from(JSON.stringify({ userId, email, role: role || 'rider' })));
    }

    // Generate JWT
    const token = jwt.sign({ userId, email, role: role || 'rider' }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      success: true,
      data: {
        user: { id: userId, email, name, phone, role: role || 'rider' },
        token,
      },
    });
  } catch (error: any) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Login
app.post('/api/users/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' });
    }

    // Find user
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Cache user data
    if (redisClient) {
      await redisClient.setEx(`user:${user.id}`, 3600, JSON.stringify({
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
      }));
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
        },
        token,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get current user profile
app.get('/api/users/me', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;

    // Try cache first
    if (redisClient) {
      const cached = await redisClient.get(`user:${decoded.userId}`);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached) });
      }
    }

    // Get from database
    const result = await pool.query(
      'SELECT id, email, name, phone, role, created_at, updated_at FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const user = result.rows[0];
    res.json({ success: true, data: user });
  } catch (error: any) {
    console.error('Get profile error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Update profile
app.put('/api/users/me', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const { name, phone } = req.body;

    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (name) {
      updates.push(`name = $${paramCount++}`);
      values.push(name);
    }
    if (phone) {
      updates.push(`phone = $${paramCount++}`);
      values.push(phone);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(decoded.userId);

    await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount}`,
      values
    );

    // Clear cache
    if (redisClient) {
      await redisClient.del(`user:${decoded.userId}`);
    }

    res.json({ success: true, message: 'Profile updated' });
  } catch (error: any) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get user settings
app.get('/api/users/me/settings', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;

    const result = await pool.query(
      'SELECT * FROM user_settings WHERE user_id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      // Return default settings
      return res.json({
        success: true,
        data: {
          darkMode: false,
          language: 'en',
          notificationsEnabled: true,
          emailNotifications: true,
          pushNotifications: true,
        },
      });
    }

    res.json({
      success: true,
      data: {
        darkMode: result.rows[0].dark_mode,
        language: result.rows[0].language,
        notificationsEnabled: result.rows[0].notifications_enabled,
        emailNotifications: result.rows[0].email_notifications,
        pushNotifications: result.rows[0].push_notifications,
      },
    });
  } catch (error: any) {
    console.error('Get settings error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Update user settings
app.put('/api/users/me/settings', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, error: 'Token required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const { darkMode, language, notificationsEnabled, emailNotifications, pushNotifications } = req.body;

    await pool.query(
      `INSERT INTO user_settings (user_id, dark_mode, language, notifications_enabled, email_notifications, push_notifications, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id) DO UPDATE SET
         dark_mode = COALESCE($2, user_settings.dark_mode),
         language = COALESCE($3, user_settings.language),
         notifications_enabled = COALESCE($4, user_settings.notifications_enabled),
         email_notifications = COALESCE($5, user_settings.email_notifications),
         push_notifications = COALESCE($6, user_settings.push_notifications),
         updated_at = CURRENT_TIMESTAMP`,
      [
        decoded.userId,
        darkMode !== undefined ? darkMode : null,
        language || null,
        notificationsEnabled !== undefined ? notificationsEnabled : null,
        emailNotifications !== undefined ? emailNotifications : null,
        pushNotifications !== undefined ? pushNotifications : null,
      ]
    );

    res.json({ success: true, message: 'Settings updated' });
  } catch (error: any) {
    console.error('Update settings error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get user by ID (for other services)
app.get('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Try cache first
    if (redisClient) {
      const cached = await redisClient.get(`user:${id}`);
      if (cached) {
        return res.json({ success: true, data: JSON.parse(cached) });
      }
    }

    const result = await pool.query(
      'SELECT id, email, name, phone, role FROM users WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const user = result.rows[0];
    res.json({ success: true, data: user });
  } catch (error: any) {
    console.error('Get user error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`User Service running on port ${PORT}`);
});

