import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { config } from '../config/env.js';
import { pool } from './pool.js';

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../database');

async function runFile(name) {
  if (config.env === 'production') {
    throw new Error('Database setup is disabled when NODE_ENV=production');
  }
  const sql = await readFile(path.join(dbDir, name), 'utf8');
  await pool.query(sql);
}

export async function applySchema() {
  await runFile('schema.sql');
}

export async function applySeed() {
  await runFile('seed.sql');
}

export async function setupDatabase({ seed = true } = {}) {
  await applySchema();
  if (seed) await applySeed();
}