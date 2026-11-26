
-- seed
TRUNCATE tasks RESTART IDENTITY CASCADE;
INSERT INTO tasks (title, description, status, created_at, updated_at) VALUES
  ('Set up CI pipeline', 'Run the backend tests automatically on every push to GitHub.', 'completed', now() - interval '5 days', now() - interval '5 days'),
  ('Design task database schema', 'Create the tasks table, status enum, index and updated_at trigger.', 'completed', now() - interval '4 days', now() - interval '4 days'),
  ('Build task list page', 'Show all tasks with a status filter, loading and error states.', 'in_progress', now() - interval '2 days', now() - interval '2 days'),
  ('Write API validation tests', 'Cover a missing title, an invalid status and a task that does not exist.', 'in_progress', now() - interval '1 day', now() - interval '1 day'),
  ('Add mobile layout', 'Make the application responsive on mobile devices.', 'pending', now() - interval '6 hours', now() - interval '6 hours'),
  ('Prepare README', 'Document setup, environment variables, database scripts and how to run tests.', 'pending', now() - interval '30 minutes', now() - interval '30 minutes');