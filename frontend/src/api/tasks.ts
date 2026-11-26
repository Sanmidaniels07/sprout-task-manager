import { request } from './client';
import type { NewTask, StatusFilter, Task, TaskStatus } from '../types/task';

export const getTasks = (status: StatusFilter, signal?: AbortSignal) =>
  request<Task[]>(`/api/tasks${status === 'all' ? '' : `?status=${status}`}`, { signal });

export const createTask = (input: NewTask) =>
  request<Task>('/api/tasks', { method: 'POST', body: input });

export const updateTaskStatus = (id: number, status: TaskStatus) =>
  request<Task>(`/api/tasks/${id}/status`, { method: 'PATCH', body: { status } });