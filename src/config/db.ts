import dotenv from "dotenv";
import path from "node:path";
import { Pool } from "pg";

// Load environment variables from project root
dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
});

// Validate DATABASE_URL
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing from .env file");
}

// Convert PORT from string to number
const port = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Invalid PORT configuration");
}

// Export application configuration
export const config = {
  port,
  databaseUrl,
};

// Create one reusable PostgreSQL connection pool
export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Handle unexpected idle connection errors
pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

// Initialize database and required tables
export const initializeDatabase = async (): Promise<void> => {
  // Verify database connection
  await pool.query("SELECT 1");

  // 1. Users table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'attendee'
        CHECK (role IN ('attendee', 'organizer')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // 2. Events table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(100) NOT NULL,
      date TIMESTAMPTZ NOT NULL,
      location TEXT NOT NULL,
      total_seats INTEGER NOT NULL
        CHECK (total_seats > 0),
      available_seats INTEGER NOT NULL
        CHECK (
          available_seats >= 0
          AND available_seats <= total_seats
        ),
      price NUMERIC(10, 2) NOT NULL
        CHECK (price >= 0),
      organizer_id INTEGER NOT NULL
        REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // 3. Bookings table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      event_id INTEGER NOT NULL
        REFERENCES events(id) ON DELETE CASCADE,
      attendee_id INTEGER NOT NULL
        REFERENCES users(id),
      tickets_booked INTEGER NOT NULL
        CHECK (tickets_booked > 0),
      total_price NUMERIC(10, 2) NOT NULL
        CHECK (total_price >= 0),
      status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'cancelled')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  console.log("Database connected successfully");
  console.log("All required tables are ready");
};
