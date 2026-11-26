import 'dotenv/config';
import { z } from 'zod';

const dbUrl = z.url({ protocol: /^postgres(ql)?$/ });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: dbUrl.optional(),
  TEST_DATABASE_URL: dbUrl.optional(),
  // One origin, or several separated by commas.
  CORS_ORIGIN: z
    .string()
    .min(1)
    .default('http://localhost:5173')
    .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),
});

function fail(lines) {
  console.error('Invalid environment configuration:');
  lines.forEach((l) => console.error(`  - ${l}`));
  process.exit(1);
}

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  fail(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
}

const env = parsed.data;
const isTest = env.NODE_ENV === 'test';
const databaseUrl = isTest ? env.TEST_DATABASE_URL : env.DATABASE_URL;

if (!databaseUrl) {
  fail([`${isTest ? 'TEST_DATABASE_URL' : 'DATABASE_URL'} is required`]);
}

export const config = {
  env: env.NODE_ENV,
  port: env.PORT,
  databaseUrl,
  corsOrigin: env.CORS_ORIGIN, // now an array
};