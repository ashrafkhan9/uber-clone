import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, getDB } from './db';
import amqp from 'amqplib';
import nodemailer from 'nodemailer';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3006;

// Middleware
app.use(cors());
app.use(express.json());

// Email transporter (configured for development - use real SMTP in production)
const emailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// RabbitMQ connection
let channel: any = null;
(async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost:5672');
    channel = await connection.createChannel();
    
    // Consume events from other services
    await channel.assertQueue('ride.created', { durable: true });
    await channel.assertQueue('ride.accepted', { durable: true });
    await channel.assertQueue('ride.completed', { durable: true });
    await channel.assertQueue('payment.processed', { durable: true });
    
    // Consume messages
    channel.consume('ride.created', async (msg: any) => {
      if (msg) {
        const data = JSON.parse(msg.content.toString());
        await sendNotification(data.riderId, 'push', 'Ride Requested', 'Your ride request has been created');
        channel.ack(msg);
      }
    });

    channel.consume('ride.accepted', async (msg: any) => {
      if (msg) {
        const data = JSON.parse(msg.content.toString());
        await sendNotification(data.riderId, 'push', 'Ride Accepted', 'A driver has accepted your ride request');
        channel.ack(msg);
      }
    });

    channel.consume('ride.completed', async (msg: any) => {
      if (msg) {
        const data = JSON.parse(msg.content.toString());
        await sendNotification(data.riderId, 'push', 'Ride Completed', 'Your ride has been completed');
        channel.ack(msg);
      }
    });

    channel.consume('payment.processed', async (msg: any) => {
      if (msg) {
        const data = JSON.parse(msg.content.toString());
        await sendNotification(data.userId, 'email', 'Payment Processed', `Payment of $${data.amount} has been processed`);
        channel.ack(msg);
      }
    });

    console.log('RabbitMQ connected and consuming messages');
  } catch (err) {
    console.error('RabbitMQ connection error:', err);
  }
})();

// Connect to MongoDB
connectDB().catch(console.error);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'notification-service' });
});

// Send notification
async function sendNotification(
  userId: string,
  type: 'push' | 'sms' | 'email',
  title: string,
  message: string
): Promise<void> {
  try {
    const db = getDB();
    const notificationsCollection = db.collection('notifications');

    const notification = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      type,
      title,
      message,
      read: false,
      createdAt: new Date(),
    };

    await notificationsCollection.insertOne(notification);

    // Send based on type
    if (type === 'email') {
      // In production, get user email from user service
      try {
        await emailTransporter.sendMail({
          from: process.env.SMTP_FROM || 'noreply@uber.com',
          to: `user-${userId}@example.com`, // Replace with actual user email
          subject: title,
          text: message,
        });
        console.log(`Email sent to user ${userId}`);
      } catch (err) {
        console.error('Email send error:', err);
      }
    } else if (type === 'sms') {
      // Integrate with SMS provider (Twilio, etc.)
      console.log(`SMS sent to user ${userId}: ${message}`);
    } else if (type === 'push') {
      // Integrate with FCM or similar push notification service
      console.log(`Push notification sent to user ${userId}: ${message}`);
    }
  } catch (error) {
    console.error('Send notification error:', error);
  }
}

// Create notification (API endpoint)
app.post('/api/notifications', async (req, res) => {
  try {
    const { userId, type, title, message } = req.body;

    if (!userId || !type || !title || !message) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    if (!['push', 'sms', 'email'].includes(type)) {
      return res.status(400).json({ success: false, error: 'Invalid notification type' });
    }

    await sendNotification(userId, type, title, message);

    res.json({ success: true, message: 'Notification sent' });
  } catch (error: any) {
    console.error('Create notification error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get user notifications
app.get('/api/notifications/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50, offset = 0, unreadOnly = false } = req.query;

    const db = getDB();
    const notificationsCollection = db.collection('notifications');

    const query: any = { userId };
    if (unreadOnly === 'true') {
      query.read = false;
    }

    const notifications = await notificationsCollection
      .find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit as string))
      .skip(parseInt(offset as string))
      .toArray();

    res.json({ success: true, data: notifications });
  } catch (error: any) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Mark notification as read
app.patch('/api/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;

    const db = getDB();
    const notificationsCollection = db.collection('notifications');

    const result = await notificationsCollection.updateOne(
      { id },
      { $set: { read: true } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, error: 'Notification not found' });
    }

    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error: any) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Mark all notifications as read
app.patch('/api/notifications/user/:userId/read-all', async (req, res) => {
  try {
    const { userId } = req.params;

    const db = getDB();
    const notificationsCollection = db.collection('notifications');

    await notificationsCollection.updateMany(
      { userId, read: false },
      { $set: { read: true } }
    );

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error: any) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get unread count
app.get('/api/notifications/:userId/unread-count', async (req, res) => {
  try {
    const { userId } = req.params;

    const db = getDB();
    const notificationsCollection = db.collection('notifications');

    const count = await notificationsCollection.countDocuments({
      userId,
      read: false,
    });

    res.json({ success: true, data: { count } });
  } catch (error: any) {
    console.error('Get unread count error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Notification Service running on port ${PORT}`);
});

