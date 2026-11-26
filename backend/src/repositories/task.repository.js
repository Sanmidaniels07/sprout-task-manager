import { query } from "../db/pool.js";

const toTask = (row) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const COLUMNS = "id, title, description, status, created_at, updated_at";

export async function findAll({ status } = {}) {
  const params = [];
  let sql = `SELECT ${COLUMNS} FROM tasks`;

  if (status) {
    params.push(status);
    sql += ` WHERE status = $${params.length}`;
  }
  sql += " ORDER BY created_at DESC, id DESC";

  const { rows } = await query(sql, params);
  return rows.map(toTask);
}

export async function findById(id) {
  const { rows } = await query(`SELECT ${COLUMNS} FROM tasks WHERE id = $1`, [
    id,
  ]);
  return rows[0] ? toTask(rows[0]) : null;
}

export async function create({ title, description }) {
  const { rows } = await query(
    `INSERT INTO tasks (title, description) VALUES ($1, $2) RETURNING ${COLUMNS}`,
    [title, description],
  );
  return toTask(rows[0]);
}

export async function updateStatus(id, status) {
  const { rows } = await query(
    `UPDATE tasks SET status = $1 WHERE id = $2 RETURNING ${COLUMNS}`,
    [status, id],
  );
  return rows[0] ? toTask(rows[0]) : null;
}
