import { STATUS_LABELS, TASK_STATUSES } from '../types/task';
import type { StatusFilter as Filter } from '../types/task';

interface Props {
  value: Filter;
  onChange: (value: Filter) => void;
}

const OPTIONS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  ...TASK_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
];

export function StatusFilter({ value, onChange }: Props) {
  return (
    <div className="filter" role="group" aria-label="Filter tasks by status">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`filter-btn${o.value === value ? ' active' : ''}`}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}