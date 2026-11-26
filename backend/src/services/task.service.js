import { AppError } from '../errors/AppError.js';
import * as taskRepository from '../repositories/task.repository.js';

const notFound = (id) => new AppError(404, 'TASK_NOT_FOUND', `Task ${id} not found`);

export const listTasks = ({ status } = {}) => taskRepository.findAll({ status });

export const createTask = ({ title, description }) =>
  taskRepository.create({ title, description });

export async function updateTaskStatus(id, status) {
  const current = await taskRepository.findById(id);
  if (!current) throw notFound(id);

  if (current.status === status) return current;

  const updated = await taskRepository.updateStatus(id, status);
  if (!updated) throw notFound(id); // deleted between the read and the write
  return updated;
}