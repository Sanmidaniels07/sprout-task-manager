import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { config } from '../src/config/env.js';
import { pool } from '../src/db/pool.js';

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../database');
const schemaOnly = process.argv.includes('--schema-only');

async function run() {
  // schema.sql drops tables and seed.sql truncates them, so never run this against production.
  if (config.env === 'production') {
    throw new Error('db:setup is disabled when NODE_ENV=production');
  }

  console.log(`Setting up the ${config.env} database (this resets the tasks table)...`);

  const schema = await readFile(path.join(dbDir, 'schema.sql'), 'utf8');
  await pool.query(schema);
  console.log('  schema applied');

  if (!schemaOnly) {
    const seed = await readFile(path.join(dbDir, 'seed.sql'), 'utf8');
    await pool.query(seed);
    console.log('  seed data inserted');
  }

  console.log('Done.');
}

try {
  await run();
} catch (err) {
  console.error('db:setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}