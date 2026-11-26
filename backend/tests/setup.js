// Must run before anything imports the config, so the app picks TEST_DATABASE_URL.
// Static imports are hoisted above this line in ES modules, so everything that
// reads the config is imported dynamically below.
process.env.NODE_ENV = 'test';

const { config } = await import('../src/config/env.js');

// Safety guard: tests wipe data, so refuse to run against anything that
// could be the dev database.
const dbName = new URL(config.databaseUrl).pathname.slice(1);

if (process.env.DATABASE_URL && config.databaseUrl === process.env.DATABASE_URL) {
  throw new Error('Refusing to run tests: TEST_DATABASE_URL is the same as DATABASE_URL.');
}
if (!dbName.toLowerCase().includes('test')) {
  throw new Error(`Refusing to run tests: database name "${dbName}" does not contain "test".`);
}

const { pool } = await import('../src/db/pool.js');
const { applySchema } = await import('../src/db/setup.js');

// Mocha root hooks: run once around the whole test run.
export const mochaHooks = {
  async beforeAll() {
    await applySchema();
  },
  async afterAll() {
    await pool.end();
  },
};