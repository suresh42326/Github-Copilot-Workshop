import { TaskFilters } from "../components/TaskFilters";
import { TaskForm } from "../components/TaskForm";
import { TaskList } from "../components/TaskList";
import { useTasks } from "../hooks/useTasks";

export function App() {
  const {
    tasks,
    status,
    loadError,
    filterMode,
    pendingAction,
    notice,
    setFilterMode,
    createTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
    retryLoad,
  } = useTasks();

  const isLoading = status === "loading" && tasks.length === 0;

  return (
    <div className="app-shell">
      <header className="hero-panel">
        <div>
          <p className="hero-kicker">React + FastAPI task board</p>
          <h1>TodoList keeps task state explicit and contract-safe.</h1>
          <p className="hero-copy">
            Create, edit, complete, reopen, and filter tasks against the backend DTOs without renaming fields or scattering fetch logic through the UI.
          </p>
        </div>
        <div className="hero-stats" aria-label="Task overview">
          <div>
            <span>{tasks.length}</span>
            <p>Visible tasks</p>
          </div>
          <div>
            <span>{filterMode}</span>
            <p>Current filter</p>
          </div>
        </div>
      </header>

      {notice ? (
        <div className="flash-message" role="status">
          {notice}
        </div>
      ) : null}

      <main className="layout-grid">
        <section className="panel panel-form">
          <div className="panel-heading">
            <p className="section-kicker">Create task</p>
            <h2>Add something concrete.</h2>
          </div>
          <TaskForm
            ariaLabel="Create task"
            submitLabel="Create task"
            busy={pendingAction?.type === "create"}
            resetOnSuccess
            onSubmit={createTask}
          />
        </section>

        <section className="panel panel-list">
          <div className="panel-heading panel-heading-inline">
            <div>
              <p className="section-kicker">Task list</p>
              <h2>Track current work.</h2>
            </div>
            <TaskFilters activeFilter={filterMode} disabled={status === "loading"} onChange={setFilterMode} />
          </div>

          {isLoading ? (
            <div className="loading-state" role="status">
              Loading tasks...
            </div>
          ) : null}

          {!isLoading && loadError ? (
            <div className="error-panel" role="alert">
              <h3>Could not load tasks</h3>
              <p>{loadError.message}</p>
              <button className="button button-primary" type="button" onClick={() => void retryLoad()}>
                Retry
              </button>
            </div>
          ) : null}

          {!isLoading && !loadError ? (
            <TaskList
              tasks={tasks}
              filterMode={filterMode}
              pendingTaskId={pendingAction?.taskId}
              onDelete={deleteTask}
              onSave={updateTask}
              onToggleCompletion={toggleTaskCompletion}
            />
          ) : null}
        </section>
      </main>
    </div>
  );
}

export default App;