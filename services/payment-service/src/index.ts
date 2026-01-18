import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './db';
import amqp from 'amqplib';
import Stripe from 'stripe';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3005;

// Initialize Stripe
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-02-24.acacia',
    })
  : null;

// Middleware
app.use(cors());
app.use(express.json());
// Stripe webhook needs raw body
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// RabbitMQ connection
let channel: any = null;
(async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost:5672');
    channel = await connection.createChannel();
    await channel.assertQueue('payment.processed', { durable: true });
    await channel.assertQueue('payment.failed', { durable: true });
    console.log('RabbitMQ connected');
  } catch (err) {
    console.error('RabbitMQ connection error:', err);
  }
})();

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'payment-service' });
});

// Create payment intent (Stripe)
app.post('/api/payments/create-intent', async (req, res) => {
  try {
    const { rideId, userId, amount, currency = 'usd', paymentMethodId } = req.body;

    if (!rideId || !userId || !amount) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    if (!stripe) {
      return res.status(500).json({ success: false, error: 'Stripe not configured' });
    }

    // Create payment intent with Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      metadata: {
        rideId,
        userId,
      },
      ...(paymentMethodId && { payment_method: paymentMethodId }),
      automatic_payment_methods: {
        enabled: true,
      },
    });

    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      },
    });
  } catch (error: any) {
    console.error('Create payment intent error:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to create payment intent' });
  }
});

// Confirm payment intent
app.post('/api/payments/confirm', async (req, res) => {
  try {
    const { paymentIntentId, rideId, userId, amount, paymentMethodId } = req.body;

    if (!paymentIntentId || !rideId || !userId || !amount) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    if (!stripe) {
      return res.status(500).json({ success: false, error: 'Stripe not configured' });
    }

    // Confirm the payment intent
    const paymentIntent = await stripe.paymentIntents.confirm(paymentIntentId, {
      payment_method: paymentMethodId,
    });

    if (paymentIntent.status === 'succeeded') {
      // Save payment to database
      const paymentId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      await pool.query(
        `INSERT INTO payments (id, ride_id, user_id, amount, status, payment_method, transaction_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [paymentId, rideId, userId, amount, 'completed', 'card', paymentIntent.id]
      );

      // Publish event
      if (channel) {
        channel.sendToQueue('payment.processed', Buffer.from(JSON.stringify({
          paymentId,
          rideId,
          userId,
          amount,
          transactionId: paymentIntent.id,
        })));
      }

      const result = await pool.query('SELECT * FROM payments WHERE id = $1', [paymentId]);
      res.json({ success: true, data: result.rows[0] });
    } else {
      res.status(400).json({ success: false, error: `Payment status: ${paymentIntent.status}` });
    }
  } catch (error: any) {
    console.error('Confirm payment error:', error);

    // Publish failure event
    if (channel && req.body.rideId) {
      channel.sendToQueue('payment.failed', Buffer.from(JSON.stringify({
        rideId: req.body.rideId,
        userId: req.body.userId,
        error: error.message,
      })));
    }

    res.status(500).json({ success: false, error: error.message || 'Payment confirmation failed' });
  }
});

// Process payment (legacy endpoint - kept for backward compatibility)
app.post('/api/payments', async (req, res) => {
  try {
    const { rideId, userId, amount, paymentMethod = 'card', paymentMethodId } = req.body;

    if (!rideId || !userId || !amount) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    // If paymentMethodId is provided, use Stripe
    if (paymentMethodId && stripe) {
      try {
        const paymentIntent = await stripe.paymentIntents.create({
          amount: Math.round(amount * 100),
          currency: 'usd',
          payment_method: paymentMethodId,
          confirm: true,
          metadata: { rideId, userId },
        });

        if (paymentIntent.status === 'succeeded') {
          const paymentId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          await pool.query(
            `INSERT INTO payments (id, ride_id, user_id, amount, status, payment_method, transaction_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [paymentId, rideId, userId, amount, 'completed', paymentMethod, paymentIntent.id]
          );

          if (channel) {
            channel.sendToQueue('payment.processed', Buffer.from(JSON.stringify({
              paymentId,
              rideId,
              userId,
              amount,
              transactionId: paymentIntent.id,
            })));
          }

          const result = await pool.query('SELECT * FROM payments WHERE id = $1', [paymentId]);
          return res.status(201).json({ success: true, data: result.rows[0] });
        }
      } catch (stripeError: any) {
        console.error('Stripe payment error:', stripeError);
        throw stripeError;
      }
    }

    // Fallback to simulated payment if no Stripe integration
    const paymentId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const transactionId = `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const paymentStatus = 'completed';

    await pool.query(
      `INSERT INTO payments (id, ride_id, user_id, amount, status, payment_method, transaction_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [paymentId, rideId, userId, amount, paymentStatus, paymentMethod, transactionId]
    );

    if (channel) {
      channel.sendToQueue('payment.processed', Buffer.from(JSON.stringify({
        paymentId,
        rideId,
        userId,
        amount,
        transactionId,
      })));
    }

    const result = await pool.query('SELECT * FROM payments WHERE id = $1', [paymentId]);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Process payment error:', error);

    if (channel && req.body.rideId) {
      channel.sendToQueue('payment.failed', Buffer.from(JSON.stringify({
        rideId: req.body.rideId,
        userId: req.body.userId,
        error: error.message,
      })));
    }

    res.status(500).json({ success: false, error: error.message || 'Payment processing failed' });
  }
});

// Payment methods routes (more specific routes first)
// Add payment method
app.post('/api/payments/methods', async (req, res) => {
  try {
    const { userId, type, lastFour, isDefault = false } = req.body;

    if (!userId || !type) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    // If this is set as default, unset other defaults
    if (isDefault) {
      await pool.query(
        'UPDATE payment_methods SET is_default = FALSE WHERE user_id = $1',
        [userId]
      );
    }

    const methodId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    await pool.query(
      `INSERT INTO payment_methods (id, user_id, type, last_four, is_default)
       VALUES ($1, $2, $3, $4, $5)`,
      [methodId, userId, type, lastFour || null, isDefault]
    );

    const result = await pool.query('SELECT * FROM payment_methods WHERE id = $1', [methodId]);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Add payment method error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get user's payment methods
app.get('/api/payments/methods/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      'SELECT * FROM payment_methods WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [userId]
    );

    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    console.error('Get payment methods error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Delete payment method (must be before /api/payments/:id to avoid route conflicts)
app.delete('/api/payments/methods/:id', async (req, res) => {
  console.log(`[DELETE] Payment method delete request for ID: ${req.params.id}`);
  try {
    const { id } = req.params;

    // Check if payment method exists
    const result = await pool.query('SELECT * FROM payment_methods WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Payment method not found' });
    }

    const paymentMethod = result.rows[0];

    // Don't allow deleting the default payment method if it's the only one
    const allMethods = await pool.query(
      'SELECT * FROM payment_methods WHERE user_id = $1',
      [paymentMethod.user_id]
    );

    if (paymentMethod.is_default && allMethods.rows.length > 1) {
      // Set another method as default before deleting
      const otherMethod = allMethods.rows.find((m: any) => m.id !== id);
      if (otherMethod) {
        await pool.query(
          'UPDATE payment_methods SET is_default = TRUE WHERE id = $1',
          [otherMethod.id]
        );
      }
    }

    // Delete the payment method
    await pool.query('DELETE FROM payment_methods WHERE id = $1', [id]);

    res.json({ success: true, message: 'Payment method deleted successfully' });
  } catch (error: any) {
    console.error('Delete payment method error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Refund payment
app.post('/api/payments/:id/refund', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    // Get payment
    const paymentResult = await pool.query('SELECT * FROM payments WHERE id = $1', [id]);
    if (paymentResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Payment not found' });
    }

    const payment = paymentResult.rows[0];
    if (payment.status !== 'completed') {
      return res.status(400).json({ success: false, error: 'Only completed payments can be refunded' });
    }

    // Update payment status
    await pool.query(
      'UPDATE payments SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['refunded', id]
    );

    // Publish event
    if (channel) {
      channel.sendToQueue('payment.refunded', Buffer.from(JSON.stringify({
        paymentId: id,
        rideId: payment.ride_id,
        userId: payment.user_id,
        amount: payment.amount,
        reason,
      })));
    }

    res.json({ success: true, message: 'Payment refunded' });
  } catch (error: any) {
    console.error('Refund payment error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Stripe webhook endpoint
app.post('/api/payments/webhook', async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(400).send('Stripe webhook not configured');
  }

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig as string, webhookSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      console.log('PaymentIntent succeeded:', paymentIntent.id);
      
      // Update payment status in database if needed
      if (paymentIntent.metadata.rideId) {
        await pool.query(
          'UPDATE payments SET status = $1 WHERE transaction_id = $2',
          ['completed', paymentIntent.id]
        );
      }
      break;

    case 'payment_intent.payment_failed':
      const failedPayment = event.data.object as Stripe.PaymentIntent;
      console.log('PaymentIntent failed:', failedPayment.id);
      
      if (failedPayment.metadata.rideId && channel) {
        channel.sendToQueue('payment.failed', Buffer.from(JSON.stringify({
          rideId: failedPayment.metadata.rideId,
          userId: failedPayment.metadata.userId,
          error: 'Payment failed',
        })));
      }
      break;

    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  res.json({ received: true });
});

app.listen(PORT, () => {
  console.log(`Payment Service running on port ${PORT}`);
  if (stripe) {
    console.log('✅ Stripe integration enabled');
  } else {
    console.log('⚠️  Stripe integration disabled (no API key)');
  }
});

