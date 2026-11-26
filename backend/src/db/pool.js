import pg from 'pg';
import { config } from '../config/env.js';

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000, // fail fast so the health check returns 503 instead of hanging
});

// A dropped idle connection must not crash the process.
pool.on('error', (err) => {
  console.error('Unexpected error on idle Postgres client:', err.message);
});

// Always pass values via params ($1, $2), never string concatenation.
export const query = (text, params) => pool.query(text, params);