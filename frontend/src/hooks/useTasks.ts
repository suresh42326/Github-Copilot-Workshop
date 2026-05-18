import { startTransition, useCallback, useEffect, useState } from "react";

import { normalizeApiError, type NormalizedApiError } from "../api/errors";
import {
  completeTask as completeTaskRequest,
  createTask as createTaskRequest,
  deleteTask as deleteTaskRequest,
  listTasks,
  reopenTask as reopenTaskRequest,
  updateTask as updateTaskRequest,
} from "../api/tasks";
import type { TaskDto, TaskWritePayload } from "../api/contracts";
import type { MutationResult } from "../types/mutations";
import type { TaskFilterMode } from "../types/tasks";

type LoadStatus = "idle" | "loading" | "success" | "error";

interface PendingAction {
  type: "create" | "update" | "complete" | "reopen" | "delete";
  taskId?: number;
}

const filterMap: Record<TaskFilterMode, { is_completed?: boolean }> = {
  all: {},
  open: { is_completed: false },
  completed: { is_completed: true },
};

export interface UseTasksResult {
  tasks: TaskDto[];
  status: LoadStatus;
  loadError: NormalizedApiError | null;
  filterMode: TaskFilterMode;
  pendingAction: PendingAction | null;
  notice: string | null;
  setFilterMode: (mode: TaskFilterMode) => void;
  createTask: (payload: TaskWritePayload) => Promise<MutationResult<TaskDto>>;
  updateTask: (taskId: number, payload: TaskWritePayload) => Promise<MutationResult<TaskDto>>;
  toggleTaskCompletion: (task: TaskDto) => Promise<MutationResult<TaskDto>>;
  deleteTask: (taskId: number) => Promise<MutationResult<void>>;
  retryLoad: () => Promise<void>;
}

export function useTasks(): UseTasksResult {
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [status, setStatus] = useState<LoadStatus>("idle");
  const [loadError, setLoadError] = useState<NormalizedApiError | null>(null);
  const [filterMode, setFilterMode] = useState<TaskFilterMode>("all");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadTasks = useCallback(async (mode: TaskFilterMode) => {
    setStatus("loading");
    setLoadError(null);

    try {
      const response = await listTasks(filterMap[mode]);
      startTransition(() => {
        setTasks(sortTasks(response.items));
        setStatus("success");
      });
    } catch (error) {
      const normalized = normalizeApiError(error);
      startTransition(() => {
        setLoadError(normalized);
        setStatus("error");
      });
    }
  }, []);

  useEffect(() => {
    void loadTasks(filterMode);
  }, [filterMode, loadTasks]);

  const createTask = useCallback(async (payload: TaskWritePayload): Promise<MutationResult<TaskDto>> => {
    setPendingAction({ type: "create" });
    setNotice(null);

    try {
      const task = await createTaskRequest(payload);
      startTransition(() => {
        setTasks((currentTasks) => upsertTask(currentTasks, task, filterMode));
        setNotice("Task created.");
      });
      return { ok: true, data: task };
    } catch (error) {
      return { ok: false, error: normalizeApiError(error) };
    } finally {
      setPendingAction(null);
    }
  }, [filterMode]);

  const updateTask = useCallback(async (taskId: number, payload: TaskWritePayload): Promise<MutationResult<TaskDto>> => {
    setPendingAction({ type: "update", taskId });
    setNotice(null);

    try {
      const task = await updateTaskRequest(taskId, payload);
      startTransition(() => {
        setTasks((currentTasks) => upsertTask(currentTasks, task, filterMode));
        setNotice("Task updated.");
      });
      return { ok: true, data: task };
    } catch (error) {
      return { ok: false, error: normalizeApiError(error) };
    } finally {
      setPendingAction(null);
    }
  }, [filterMode]);

  const toggleTaskCompletion = useCallback(async (task: TaskDto): Promise<MutationResult<TaskDto>> => {
    setPendingAction({ type: task.is_completed ? "reopen" : "complete", taskId: task.id });
    setNotice(null);

    try {
      const updatedTask = task.is_completed ? await reopenTaskRequest(task.id) : await completeTaskRequest(task.id);
      startTransition(() => {
        setTasks((currentTasks) => upsertTask(currentTasks, updatedTask, filterMode));
        setNotice(task.is_completed ? "Task reopened." : "Task completed.");
      });
      return { ok: true, data: updatedTask };
    } catch (error) {
      return { ok: false, error: normalizeApiError(error) };
    } finally {
      setPendingAction(null);
    }
  }, [filterMode]);

  const deleteTask = useCallback(async (taskId: number): Promise<MutationResult<void>> => {
    setPendingAction({ type: "delete", taskId });
    setNotice(null);

    try {
      await deleteTaskRequest(taskId);
      startTransition(() => {
        setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskId));
        setNotice("Task deleted.");
      });
      return { ok: true, data: undefined };
    } catch (error) {
      return { ok: false, error: normalizeApiError(error) };
    } finally {
      setPendingAction(null);
    }
  }, []);

  const retryLoad = useCallback(async () => {
    await loadTasks(filterMode);
  }, [filterMode, loadTasks]);

  return {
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
  };
}

function sortTasks(tasks: TaskDto[]): TaskDto[] {
  return [...tasks].sort((left, right) => {
    if (left.updated_at === right.updated_at) {
      return right.id - left.id;
    }

    return left.updated_at < right.updated_at ? 1 : -1;
  });
}

function upsertTask(tasks: TaskDto[], task: TaskDto, filterMode: TaskFilterMode): TaskDto[] {
  const remainingTasks = tasks.filter((currentTask) => currentTask.id !== task.id);
  if (!matchesFilter(task, filterMode)) {
    return remainingTasks;
  }

  return sortTasks([task, ...remainingTasks]);
}

function matchesFilter(task: TaskDto, filterMode: TaskFilterMode): boolean {
  if (filterMode === "open") {
    return !task.is_completed;
  }

  if (filterMode === "completed") {
    return task.is_completed;
  }

  return true;
}