import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './db';
import amqp from 'amqplib';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3007;

// Middleware
app.use(cors());
app.use(express.json());

// RabbitMQ connection
let channel: any = null;
(async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost:5672');
    channel = await connection.createChannel();
    await channel.assertQueue('rating.created', { durable: true });
    console.log('RabbitMQ connected');
  } catch (err) {
    console.error('RabbitMQ connection error:', err);
  }
})();

// Helper function to update user's average rating
async function updateUserRating(userId: string): Promise<void> {
  try {
    const result = await pool.query(
      `SELECT AVG(rating) as avg_rating, COUNT(*) as total
       FROM ratings WHERE rated_id = $1`,
      [userId]
    );

    const avgRating = parseFloat(result.rows[0].avg_rating) || 0;
    const totalRatings = parseInt(result.rows[0].total) || 0;

    await pool.query(
      `INSERT INTO user_ratings (user_id, average_rating, total_ratings, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id) DO UPDATE SET
         average_rating = $2,
         total_ratings = $3,
         updated_at = CURRENT_TIMESTAMP`,
      [userId, avgRating.toFixed(2), totalRatings]
    );
  } catch (error) {
    console.error('Update user rating error:', error);
  }
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'rating-service' });
});

// Create rating
app.post('/api/ratings', async (req, res) => {
  try {
    const { rideId, raterId, ratedId, rating, comment } = req.body;

    if (!rideId || !raterId || !ratedId || !rating) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, error: 'Rating must be between 1 and 5' });
    }

    // Check if rating already exists for this ride and rater
    const existing = await pool.query(
      'SELECT id FROM ratings WHERE ride_id = $1 AND rater_id = $2',
      [rideId, raterId]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ success: false, error: 'Rating already exists for this ride' });
    }

    const ratingId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    await pool.query(
      `INSERT INTO ratings (id, ride_id, rater_id, rated_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [ratingId, rideId, raterId, ratedId, rating, comment || null]
    );

    // Update user's average rating
    await updateUserRating(ratedId);

    // Publish event
    if (channel) {
      channel.sendToQueue('rating.created', Buffer.from(JSON.stringify({
        ratingId,
        rideId,
        raterId,
        ratedId,
        rating,
      })));
    }

    const result = await pool.query('SELECT * FROM ratings WHERE id = $1', [ratingId]);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Create rating error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get rating by ID
app.get('/api/ratings/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM ratings WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Rating not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Get rating error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get ratings for a user
app.get('/api/ratings/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const result = await pool.query(
      `SELECT * FROM ratings WHERE rated_id = $1
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [userId, parseInt(limit as string), parseInt(offset as string)]
    );

    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    console.error('Get user ratings error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get ratings for a ride
app.get('/api/ratings/ride/:rideId', async (req, res) => {
  try {
    const { rideId } = req.params;

    const result = await pool.query(
      'SELECT * FROM ratings WHERE ride_id = $1 ORDER BY created_at DESC',
      [rideId]
    );

    res.json({ success: true, data: result.rows });
  } catch (error: any) {
    console.error('Get ride ratings error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get user's average rating
app.get('/api/ratings/user/:userId/average', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      'SELECT * FROM user_ratings WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.json({
        success: true,
        data: {
          userId,
          averageRating: 0,
          totalRatings: 0,
        },
      });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Get average rating error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Update rating
app.put('/api/ratings/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (rating !== undefined && (rating < 1 || rating > 5)) {
      return res.status(400).json({ success: false, error: 'Rating must be between 1 and 5' });
    }

    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (rating !== undefined) {
      updates.push(`rating = $${paramCount++}`);
      values.push(rating);
    }
    if (comment !== undefined) {
      updates.push(`comment = $${paramCount++}`);
      values.push(comment);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }

    values.push(id);

    const result = await pool.query(
      `UPDATE ratings SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Rating not found' });
    }

    // Update user's average rating
    await updateUserRating(result.rows[0].rated_id);

    res.json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    console.error('Update rating error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Delete rating
app.delete('/api/ratings/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('SELECT * FROM ratings WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Rating not found' });
    }

    const ratedId = result.rows[0].rated_id;

    await pool.query('DELETE FROM ratings WHERE id = $1', [id]);

    // Update user's average rating
    await updateUserRating(ratedId);

    res.json({ success: true, message: 'Rating deleted' });
  } catch (error: any) {
    console.error('Delete rating error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Rating Service running on port ${PORT}`);
});

