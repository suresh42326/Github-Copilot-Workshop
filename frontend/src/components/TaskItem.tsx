import { useState } from "react";

import type { TaskDto, TaskWritePayload } from "../api/contracts";
import type { MutationResult } from "../types/mutations";
import { formatDisplayTimestamp } from "../utils/datetime";
import { TaskForm } from "./TaskForm";

interface TaskItemProps {
  task: TaskDto;
  busy: boolean;
  onDelete: (taskId: number) => Promise<MutationResult<void>>;
  onSave: (taskId: number, payload: TaskWritePayload) => Promise<MutationResult<TaskDto>>;
  onToggleCompletion: (task: TaskDto) => Promise<MutationResult<TaskDto>>;
}

export function TaskItem({ task, busy, onDelete, onSave, onToggleCompletion }: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const dueAt = formatDisplayTimestamp(task.due_at);
  const updatedAt = formatDisplayTimestamp(task.updated_at);

  async function handleSave(payload: TaskWritePayload): Promise<MutationResult<TaskDto>> {
    setActionError(null);
    const result = await onSave(task.id, payload);
    if (result.ok) {
      setIsEditing(false);
      return result;
    }

    setActionError(result.error.message);
    return result;
  }

  async function handleToggleCompletion() {
    setActionError(null);
    const result = await onToggleCompletion(task);
    if (!result.ok) {
      setActionError(result.error.message);
    }
  }

  async function handleDelete() {
    setActionError(null);
    const result = await onDelete(task.id);
    if (!result.ok) {
      setActionError(result.error.message);
    }
  }

  return (
    <li className="task-card">
      <div className="task-card-header">
        <div>
          <p className="task-meta">Task #{task.id}</p>
          <h3 className="task-title">{task.title}</h3>
        </div>
        <span className={`status-badge${task.is_completed ? " is-complete" : ""}`}>
          {task.is_completed ? "Completed" : "Open"}
        </span>
      </div>

      {isEditing ? (
        <TaskForm
          ariaLabel={`Edit task ${task.id}`}
          submitLabel="Save changes"
          busy={busy}
          initialValues={{
            title: task.title,
            description: task.description,
            due_at: task.due_at,
          }}
          onSubmit={handleSave}
          onCancel={() => {
            setIsEditing(false);
            setActionError(null);
          }}
        />
      ) : (
        <>
          {task.description ? <p className="task-description">{task.description}</p> : null}
          <dl className="task-detail-grid">
            <div>
              <dt>Due</dt>
              <dd>{dueAt ?? "No due date"}</dd>
            </div>
            <div>
              <dt>Updated</dt>
              <dd>{updatedAt ?? "Just now"}</dd>
            </div>
          </dl>

          <div className="task-actions">
            <button className="button button-primary" type="button" disabled={busy} onClick={handleToggleCompletion}>
              {busy ? "Working..." : task.is_completed ? "Reopen" : "Complete"}
            </button>
            <button className="button button-secondary" type="button" disabled={busy} onClick={() => setIsEditing(true)}>
              Edit
            </button>
            <button className="button button-danger" type="button" disabled={busy} onClick={handleDelete}>
              Delete
            </button>
          </div>
        </>
      )}

      {actionError ? (
        <div className="form-error" role="alert">
          {actionError}
        </div>
      ) : null}
    </li>
  );
}