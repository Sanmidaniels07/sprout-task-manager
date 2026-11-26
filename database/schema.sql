DROP TABLE IF EXISTS tasks CASCADE;
DROP TYPE IF EXISTS task_status;

CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed');

CREATE TABLE tasks (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title      VARCHAR(200) NOT NULL CHECK (length(btrim(title)) > 0),
  description VARCHAR(1000) NOT NULL DEFAULT '',
  status     task_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_tasks_status_created_at ON tasks (status, created_at DESC);

CREATE OR REPLACE FUNCTION set_tasks_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON tasks
FOR EACH ROW EXECUTE FUNCTION set_tasks_updated_at();
