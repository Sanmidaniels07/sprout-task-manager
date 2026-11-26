# Sprout Task Manager

![Backend CI](https://github.com/Sanmidaniels07/sprout-task-manager/actions/workflows/backend-ci.yml/badge.svg)
![Frontend CI](https://github.com/Sanmidaniels07/sprout-task-manager/actions/workflows/frontend-ci.yml/badge.svg)

A small full-stack task manager: a React front end and an Express REST API backed by PostgreSQL.

## Features

- List tasks, newest first
- Create a task, with a title and an optional description
- Change a task's status (pending, in progress, completed)
- Filter tasks by status; the filter is kept in the URL (`?status=pending`)
- Loading, empty and error states, with a Retry button
- Responsive layout

## Tech stack

- **Frontend:** React, TypeScript, Vite, plain CSS
- **Backend:** Node.js, Express 5, `pg`, Zod, Helmet, CORS
- **Database:** PostgreSQL (Neon in development)
- **Tests:** Mocha, Chai, Supertest
- **CI:** GitHub Actions

## Project structure

```
backend/
  src/
    config/        environment variables, validated with Zod
    db/            connection pool and the schema/seed helpers
    errors/        AppError class
    middleware/    validate, notFound, errorHandler
    validation/    Zod schemas for task input
    routes/        URL wiring (tasks, health)
    controllers/   HTTP only: read input, call a service, send the response
    services/      business rules (for example "task not found")
    repositories/  SQL only
    app.js         builds the Express app (no listen)
    server.js      starts the server
  scripts/db-setup.js   applies schema.sql and seed.sql
  tests/                Mocha + Supertest tests
frontend/
  src/
    api/           fetch client and task API calls
    components/    TaskForm, StatusFilter, TaskList, TaskItem, ErrorMessage
    hooks/         useTasks (state and actions)
    types/         Task types and status labels
    utils/         date formatting
database/
  schema.sql       table, enum, index and updated_at trigger
  seed.sql         6 sample tasks
.github/workflows/
  backend-ci.yml
  frontend-ci.yml
```

A request flows through the backend layers in one direction: routes, then validation, controller, service, repository, database. Each layer has one job, and `app.js` never calls `listen()`, so Supertest can import the app directly.

## Prerequisites

- Node.js 20.19+ (or 22.12+) and npm
- A PostgreSQL database: a free [Neon](https://neon.tech) project, or a local install

## Install

From the project root:

```bash
npm run install:all
```

Or install each app separately:

```bash
cd backend && npm install
cd ../frontend && npm install
```

## Environment variables

In both `backend/` and `frontend/`, copy `.env.example` to `.env` and fill in the values. `.env` files are git-ignored and must never be committed.

**`backend/.env`**

| Variable | Purpose | Example |
|---|---|---|
| `NODE_ENV` | `development`, `test` or `production` | `development` |
| `PORT` | Port the API listens on (default 4000) | `4000` |
| `DATABASE_URL` | Development database | `postgresql://user:password@host/taskmanager_dev?sslmode=verify-full` |
| `TEST_DATABASE_URL` | Test database, used when `NODE_ENV=test` | `postgresql://user:password@host/taskmanager_test?sslmode=verify-full` |
| `CORS_ORIGIN` | Allowed front-end origin(s), comma-separated | `http://localhost:5173` |

**`frontend/.env`**

| Variable | Purpose | Example |
|---|---|---|
| `VITE_API_URL` | Base URL of the API, no trailing slash | `http://localhost:4000` |

Notes:

- `TEST_DATABASE_URL` must point to a **separate** database whose name contains `test`. The test suite refuses to run otherwise, so your development data is never wiped.
- A local PostgreSQL has no SSL. If you use one, remove `?sslmode=verify-full` from the URLs, for example `postgresql://postgres:postgres@localhost:5432/taskmanager_dev`.

## Database setup

1. Create two empty databases, one for development and one for tests. On Neon, create them in the console. With a local PostgreSQL:

   ```bash
   createdb taskmanager_dev
   createdb taskmanager_test
   ```

   (or run `CREATE DATABASE taskmanager_dev;` and `CREATE DATABASE taskmanager_test;` in `psql`). Then put their URLs in `backend/.env`.

2. Apply the schema and sample data to the development database:

   ```bash
   cd backend
   npm run db:setup
   ```

   `db:setup` runs `database/schema.sql` and then `database/seed.sql`. It drops and recreates the `tasks` table, so it is blocked when `NODE_ENV=production`. Use `npm run db:setup -- --schema-only` to skip the sample data.

Alternatively, paste the contents of `database/schema.sql` and then `database/seed.sql` into your database's SQL editor.

The test database needs no manual setup: the tests apply the schema themselves.

## Run

From the project root, start both apps:

```bash
npm run dev
```

Or in two terminals:

```bash
# terminal 1: API on http://localhost:4000
cd backend && npm run dev
```

```bash
# terminal 2: web app on http://localhost:5173
cd frontend && npm run dev
```

Open http://localhost:5173. A quick API check is http://localhost:4000/api/health, which returns `{"status":"ok","database":"up"}`.

## Tests

From the project root (or from `backend/`):

```bash
npm test
```

The suite has 25 tests. It covers the five required scenarios (listing tasks, creating a task, rejecting invalid or missing data, updating a status, and a task that doesn't exist), plus the status filter, trimming and length limits, invalid JSON, invalid and out-of-range ids, the same-status update, the health check and unknown routes.

`npm test` runs Mocha and Supertest against the database in `TEST_DATABASE_URL`. The suite refuses to run if that URL matches `DATABASE_URL` or the database name does not contain "test", so dev data is never touched.

Before each test, `seed.sql` truncates the table and re-inserts 6 tasks with `RESTART IDENTITY`, so ids always start at 1. Tests rely on this: for example, task 3 is always the "in progress" one, and task 9999 never exists. Each test starts from the same known state, so tests don't depend on each other or on running order.

## API reference

All successful responses are wrapped as `{ "data": ... }`. All errors use `{ "error": { "code", "message", "details" } }`, except the health check, which reports its status directly (`{ "status": "ok", "database": "up" }`, or `{ "status": "error", "database": "down" }` with a 503).

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks the API and the database |
| GET | `/api/tasks` | Lists tasks, newest first. Optional `?status=pending\|in_progress\|completed` |
| POST | `/api/tasks` | Creates a task |
| PATCH | `/api/tasks/:id/status` | Changes a task's status |

### `GET /api/tasks?status=pending`

```json
{
  "data": [
    {
      "id": 6,
      "title": "Prepare README",
      "description": "Document setup, environment variables, database scripts and how to run tests.",
      "status": "pending",
      "createdAt": "2026-11-26T10:00:00.000Z",
      "updatedAt": "2026-11-26T10:00:00.000Z"
    }
  ]
}
```

### `POST /api/tasks`

Request body: `title` (required, 1 to 200 characters after trimming) and `description` (optional, up to 1000 characters).

```bash
curl -i -X POST http://localhost:4000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Write docs","description":"Finish the README"}'
```

Returns `201`, a `Location: /api/tasks/7` header, and the new task in `data` with status `pending`.

### `PATCH /api/tasks/:id/status`

```bash
curl -X PATCH http://localhost:4000/api/tasks/3/status \
  -H "Content-Type: application/json" \
  -d '{"status":"completed"}'
```

Returns `200` with the updated task in `data`.

### Errors

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": [{ "field": "title", "message": "Title is required" }]
  }
}
```

| Status | When |
|---|---|
| 200 | Success (list, status update) |
| 201 | Task created |
| 400 | Validation failed (`VALIDATION_ERROR`) or invalid JSON (`INVALID_JSON`) |
| 404 | Unknown route (`ROUTE_NOT_FOUND`) or task not found (`TASK_NOT_FOUND`) |
| 413 | Request body over 100 kB (`PAYLOAD_TOO_LARGE`) |
| 500 | Unexpected error (`INTERNAL_ERROR`); the real error is logged, never sent |
| 503 | Health check cannot reach the database |

## CI

Two GitHub Actions workflows run on every push and pull request that touches the relevant folders:

- **Backend CI** (`backend-ci.yml`) starts a throwaway PostgreSQL 16 container, installs dependencies with `npm ci` and runs `npm test` on Node 20 and 22. There is no separate schema step: the test setup hook creates the schema in the container's database.
- **Frontend CI** (`frontend-ci.yml`) installs dependencies, runs the linter and builds the app (which includes the TypeScript check) on Node 20 and 22.

The container credentials in the workflow are throwaway values for a database that exists for one job. No real secrets are stored in the repository.

## Decisions and trade-offs

**Backend**

- **Response shape.** Successful responses are wrapped as `{ "data": ... }` and errors as `{ "error": { "code", "message", "details" } }`, so clients can tell them apart by the top-level key.
- **Validation errors use 400, not 422.** Every invalid input (a missing field, a bad id or status) returns 400 `VALIDATION_ERROR` with a `details` list of `{ field, message }`. Malformed JSON also returns 400, with the code `INVALID_JSON`. One status code is simpler for clients, and 400 is the common convention for request validation.
- **Same status is a 200 no-op, not 409.** `PATCH /api/tasks/:id/status` with the task's current status returns 200 with the task unchanged and does not write, so `updatedAt` only changes on real changes. PATCH should be idempotent: retries, double clicks and stale UI state shouldn't produce errors for a change that is already in place.
- **`Location` header on create.** `POST /api/tasks` returns 201 with `Location: /api/tasks/:id`.
- **Unknown fields are ignored.** Extra properties in a request body are stripped, not rejected.
- **Ids are validated before the database.** Ids must be positive integers up to 2147483647 (the Postgres INTEGER limit), so an out-of-range id gets a 400 instead of a database error.
- **Filtering happens on the server.** `GET /api/tasks?status=...` filters in SQL, using the `(status, created_at DESC)` index.
- **Layered structure.** Routes, controllers, services and repositories each have one job, and SQL only ever appears in the repositories, always with `$1, $2` parameters.

**Frontend**

- **Server-side filter, kept in the URL.** The filter calls `GET /api/tasks?status=...` and is stored in `?status=...` with `history.replaceState`, so refreshing or sharing the link keeps it. Switching filters aborts the older request, so a slow response can't overwrite a newer one.
- **Optimistic status updates.** The UI changes first, the task's control is disabled while its request is in flight, and a failure rolls the task back and shows an error message.
- **Filter consistency.** With a filter active, a task whose new status no longer matches leaves the list immediately. If the update then fails, it returns to its sorted position.
- **New tasks.** They are always `pending`. If the active filter would hide the new task, the app switches to All and shows "Task added. Showing all tasks." The notice disappears after a few seconds.
- **No UI library or router.** The app uses plain CSS and the browser's own APIs (`fetch`, `URLSearchParams`, `Intl.RelativeTimeFormat`).

## Outstanding / what I would add next

- Front-end tests (for example Vitest and Testing Library); only the backend has tests.
- Editing and deleting tasks. The API has no `GET /api/tasks/:id`, so the `Location` header points to a URL that doesn't exist yet.
- Authentication and per-user tasks.
- Pagination for long task lists.
- Deployment; the app only runs locally.