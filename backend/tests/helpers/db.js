import { applySeed } from '../../src/db/setup.js';

// seed.sql truncates the table and restarts ids, so every test starts
// from the same 6 tasks (ids 1 to 6).
export const resetDatabase = () => applySeed();