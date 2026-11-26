import { ErrorMessage } from './components/ErrorMessage';
import { StatusFilter } from './components/StatusFilter';
import { TaskForm } from './components/TaskForm';
import { TaskList } from './components/TaskList';
import { useTasks } from './hooks/useTasks';

export default function App() {
  const {
    filter,
    setFilter,
    tasks,
    loading,
    error,
    retry,
    changeStatus,
    pendingIds,
    updateError,
    dismissUpdateError,
    addTask,
    notice,
  } = useTasks();

  return (
    <main className="container">
      <header>
        <h1>Sprout Tasks</h1>
      </header>

      <TaskForm onSubmit={addTask} />

      <section aria-labelledby="tasks-heading">
        <div className="list-header">
          <h2 id="tasks-heading">Tasks</h2>
          <StatusFilter value={filter} onChange={setFilter} />
        </div>

        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {updateError && <ErrorMessage message={updateError} onDismiss={dismissUpdateError} />}

        <TaskList
          tasks={tasks}
          filter={filter}
          loading={loading}
          error={error}
          pendingIds={pendingIds}
          onRetry={retry}
          onStatusChange={changeStatus}
        />
      </section>
    </main>
  );
}