import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'ratingdb',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

// Initialize database schema
pool.query(`
  CREATE TABLE IF NOT EXISTS ratings (
    id VARCHAR(255) PRIMARY KEY,
    ride_id VARCHAR(255) NOT NULL,
    rater_id VARCHAR(255) NOT NULL,
    rated_id VARCHAR(255) NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_ratings (
    user_id VARCHAR(255) PRIMARY KEY,
    average_rating DECIMAL(3, 2) DEFAULT 0,
    total_ratings INTEGER DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_ratings_ride_id ON ratings(ride_id);
  CREATE INDEX IF NOT EXISTS idx_ratings_rater_id ON ratings(rater_id);
  CREATE INDEX IF NOT EXISTS idx_ratings_rated_id ON ratings(rated_id);
  CREATE INDEX IF NOT EXISTS idx_ratings_created_at ON ratings(created_at);
`).catch(err => console.error('Database initialization error:', err));

export default pool;

