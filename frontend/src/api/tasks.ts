import { apiRequest } from "./client";
import type { TaskDto, TaskListFilterParams, TaskListResponse, TaskWritePayload } from "./contracts";

export function listTasks(filters: TaskListFilterParams = {}): Promise<TaskListResponse> {
  const params = new URLSearchParams();
  if (typeof filters.is_completed === "boolean") {
    params.set("is_completed", String(filters.is_completed));
  }

  const query = params.size > 0 ? `?${params.toString()}` : "";
  return apiRequest<TaskListResponse>(`/tasks${query}`);
}

export function createTask(payload: TaskWritePayload): Promise<TaskDto> {
  return apiRequest<TaskDto>("/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateTask(taskId: number, payload: TaskWritePayload): Promise<TaskDto> {
  return apiRequest<TaskDto>(`/tasks/${taskId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function completeTask(taskId: number): Promise<TaskDto> {
  return apiRequest<TaskDto>(`/tasks/${taskId}/complete`, {
    method: "POST",
  });
}

export function reopenTask(taskId: number): Promise<TaskDto> {
  return apiRequest<TaskDto>(`/tasks/${taskId}/reopen`, {
    method: "POST",
  });
}

export function deleteTask(taskId: number): Promise<void> {
  return apiRequest<void>(`/tasks/${taskId}`, {
    method: "DELETE",
  });
}