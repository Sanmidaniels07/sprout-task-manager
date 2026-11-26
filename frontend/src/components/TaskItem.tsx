import { STATUS_LABELS, TASK_STATUSES, isTaskStatus } from '../types/task';
import type { Task, TaskStatus } from '../types/task';
import { fullDate, timeAgo } from '../utils/date';

interface Props {
  task: Task;
  pending: boolean;
  onStatusChange: (id: number, status: TaskStatus) => void;
}

export function TaskItem({ task, pending, onStatusChange }: Props) {
  const selectId = `status-${task.id}`;

  return (
    <li className="task" aria-busy={pending}>
      <div className="task-main">
        <h3 className="task-title">{task.title}</h3>
        {task.description && <p className="task-desc">{task.description}</p>}
        <p className="task-meta">
          <span className={`badge badge-${task.status}`}>{STATUS_LABELS[task.status]}</span>
          <time dateTime={task.createdAt} title={fullDate(task.createdAt)}>
            Created {timeAgo(task.createdAt)}
          </time>
        </p>
      </div>

      <div className="task-actions">
        <label htmlFor={selectId} className="sr-only">
          Status for {task.title}
        </label>
        <select
          id={selectId}
          value={task.status}
          disabled={pending}
          onChange={(e) => {
            if (isTaskStatus(e.target.value)) onStatusChange(task.id, e.target.value);
          }}
        >
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
    </li>
  );
}