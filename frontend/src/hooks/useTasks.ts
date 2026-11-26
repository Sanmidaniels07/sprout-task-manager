import { useCallback, useEffect, useRef, useState } from 'react';
import { createTask, getTasks, updateTaskStatus } from '../api/tasks';
import { getErrorMessage } from '../api/client';
import { isTaskStatus } from '../types/task';
import type { NewTask, StatusFilter, Task, TaskStatus } from '../types/task';

const readFilterFromUrl = (): StatusFilter => {
  const value = new URLSearchParams(window.location.search).get('status');
  return isTaskStatus(value) ? value : 'all';
};

const writeFilterToUrl = (filter: StatusFilter) => {
  const url = new URL(window.location.href);
  if (filter === 'all') url.searchParams.delete('status');
  else url.searchParams.set('status', filter);
  window.history.replaceState(null, '', url);
};

const byNewest = (a: Task, b: Task) =>
  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id;

export function useTasks() {
  const [filter, setFilterState] = useState<StatusFilter>(readFilterFromUrl);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingIds, setPendingIds] = useState<Set<number>>(new Set());
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Lets async callbacks see the filter that is active *now*, not when they started.
  const filterRef = useRef(filter);
  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

   // Load tasks whenever the filter changes or Retry is pressed.
  useEffect(() => {
    const controller = new AbortController();

    getTasks(filter, controller.signal)
      .then((data) => setTasks(data))
      .catch((err) => {
        if (!controller.signal.aborted) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    // Switching filters quickly cancels the older request, so a slow
    // response can never overwrite a newer one.
    return () => controller.abort();
  }, [filter, reloadKey]);

    const setFilter = useCallback((next: StatusFilter) => {
    // Same filter: the effect won't re-run, so don't start a load that never ends.
    if (next === filterRef.current) return;

    setFilterState(next);
    writeFilterToUrl(next);
    setNotice(null);
    setUpdateError(null);
    setLoading(true);
    setError(null);
  }, []);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Optimistic update: change the UI first, then call the API, and roll back on failure.
  // With a filter active, a task whose new status no longer matches leaves the list at once.
  const changeStatus = useCallback(
    async (id: number, status: TaskStatus) => {
      const original = tasks.find((t) => t.id === id);
      if (!original || original.status === status || pendingIds.has(id)) return;

      setUpdateError(null);
      setNotice(null);
      setPendingIds((prev) => new Set(prev).add(id));
      setTasks((cur) => {
        const next = cur.map((t) => (t.id === id ? { ...t, status } : t));
        return filter === 'all' ? next : next.filter((t) => t.status === filter);
      });

      try {
        const saved = await updateTaskStatus(id, status);
        setTasks((cur) => cur.map((t) => (t.id === id ? saved : t)));
      } catch (err) {
        const active = filterRef.current;
        if (active === 'all' || active === original.status) {
          setTasks((cur) =>
            cur.some((t) => t.id === id)
              ? cur.map((t) => (t.id === id ? original : t))
              : [...cur, original].sort(byNewest),
          );
        }
        setUpdateError(`Couldn't update "${original.title}". ${getErrorMessage(err)}`);
      } finally {
        setPendingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    },
    [tasks, pendingIds, filter],
  );

  // Throws on failure so the form can show field errors; the hook only handles success.
  const addTask = useCallback(
    async (input: NewTask) => {
      const task = await createTask(input);
      setUpdateError(null);

      // New tasks are always "pending". If the active filter would hide it, switch to All.
      if (filter === 'all' || filter === task.status) {
        setTasks((cur) => [task, ...cur]);
        setNotice('Task added.');
      } else {
        setFilter('all');
        setNotice('Task added. Showing all tasks.');
      }
    },
    [filter, setFilter],
  );

  return {
    filter,
    setFilter,
    tasks,
    loading,
    error,
    retry,
    changeStatus,
    pendingIds,
    updateError,
    dismissUpdateError: () => setUpdateError(null),
    addTask,
    notice,
  };
}