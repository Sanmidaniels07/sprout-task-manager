import { STATUS_LABELS } from '../types/task';
import type { StatusFilter, Task, TaskStatus } from '../types/task';
import { ErrorMessage } from './ErrorMessage';
import { TaskItem } from './TaskItem';

interface Props {
  tasks: Task[];
  filter: StatusFilter;
  loading: boolean;
  error: string | null;
  pendingIds: Set<number>;
  onRetry: () => void;
  onStatusChange: (id: number, status: TaskStatus) => void;
}

export function TaskList({ tasks, filter, loading, error, pendingIds, onRetry, onStatusChange }: Props) {
  if (loading) {
    return (
      <p className="state-message" role="status">
        Loading tasks…
      </p>
    );
  }

  if (error) return <ErrorMessage message={error} onRetry={onRetry} />;

  if (tasks.length === 0) {
    const text =
      filter === 'all' ? 'No tasks yet. Add your first one above.' : `No ${STATUS_LABELS[filter].toLowerCase()} tasks.`;
    return <p className="state-message">{text}</p>;
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} pending={pendingIds.has(task.id)} onStatusChange={onStatusChange} />
      ))}
    </ul>
  );
}