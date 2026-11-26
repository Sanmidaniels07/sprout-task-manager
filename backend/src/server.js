import app from './app.js';
import { config } from './config/env.js';
import { pool } from './db/pool.js';

const server = app.listen(config.port, () => {
  console.log(`API running at http://localhost:${config.port}`);
});

let shuttingDown = false;

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received, shutting down...`);

  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  // Force exit if connections refuse to close.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));