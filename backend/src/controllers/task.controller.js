import * as taskService from '../services/task.service.js';

export async function list(req, res) {
  const tasks = await taskService.listTasks(req.validated.query);
  res.status(200).json({ data: tasks });
}

export async function create(req, res) {
  const task = await taskService.createTask(req.validated.body);
  res.status(201).location(`/api/tasks/${task.id}`).json({ data: task });
}

export async function updateStatus(req, res) {
  const { id } = req.validated.params;
  const { status } = req.validated.body;
  const task = await taskService.updateTaskStatus(id, status);
  res.status(200).json({ data: task });
}