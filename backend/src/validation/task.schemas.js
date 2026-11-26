import { z } from 'zod';

export const TASK_STATUSES = ['pending', 'in_progress', 'completed'];

const PG_INT_MAX = 2147483647;

export const statusSchema = z.enum(TASK_STATUSES, {
  error: (iss) =>
    iss.input === undefined
      ? 'Status is required'
      : `Status must be one of: ${TASK_STATUSES.join(', ')}`,
});

const title = z
  .string({
    error: (iss) => (iss.input === undefined ? 'Title is required' : 'Title must be a string'),
  })
  .trim()
  .min(1, 'Title is required')
  .max(200, 'Title must be at most 200 characters');

const description = z
  .string({ error: 'Description must be a string' })
  .trim()
  .max(1000, 'Description must be at most 1000 characters')
  .default('');

export const createTaskBody = z.object({ title, description });

export const updateStatusBody = z.object({ status: statusSchema });


export const idParams = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, 'Id must be a positive integer')
    .transform(Number)
    .pipe(z.number().max(PG_INT_MAX, 'Id is too large')),
});

export const listTasksQuery = z.object({ status: statusSchema.optional() });