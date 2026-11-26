import { config } from '../src/config/env.js';
import { pool } from '../src/db/pool.js';
import { setupDatabase } from '../src/db/setup.js';

const schemaOnly = process.argv.includes('--schema-only');

try {
  console.log(`Setting up the ${config.env} database (this resets the tasks table)...`);
  await setupDatabase({ seed: !schemaOnly });
  console.log(schemaOnly ? 'Schema applied.' : 'Schema applied and seed data inserted.');
} catch (err) {
  console.error('db:setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}