import type { TaskDto, TaskWritePayload } from "../api/contracts";
import type { MutationResult } from "../types/mutations";
import type { TaskFilterMode } from "../types/tasks";
import { TaskItem } from "./TaskItem";

interface TaskListProps {
  tasks: TaskDto[];
  filterMode: TaskFilterMode;
  pendingTaskId?: number;
  onDelete: (taskId: number) => Promise<MutationResult<void>>;
  onSave: (taskId: number, payload: TaskWritePayload) => Promise<MutationResult<TaskDto>>;
  onToggleCompletion: (task: TaskDto) => Promise<MutationResult<TaskDto>>;
}

export function TaskList({ tasks, filterMode, pendingTaskId, onDelete, onSave, onToggleCompletion }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <section className="empty-state" aria-live="polite">
        <p className="empty-state-kicker">Nothing queued</p>
        <h2>No tasks match this view.</h2>
        <p>{emptyStateMessage(filterMode)}</p>
      </section>
    );
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          busy={pendingTaskId === task.id}
          onDelete={onDelete}
          onSave={onSave}
          onToggleCompletion={onToggleCompletion}
        />
      ))}
    </ul>
  );
}

function emptyStateMessage(filterMode: TaskFilterMode): string {
  if (filterMode === "open") {
    return "Every tracked task is complete right now.";
  }

  if (filterMode === "completed") {
    return "Finish a task to see it appear in the completed list.";
  }

  return "Create your first task to populate the board.";
}