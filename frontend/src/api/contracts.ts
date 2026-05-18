export interface TaskDto {
  id: number;
  title: string;
  description: string | null;
  is_completed: boolean;
  due_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: TaskDto[];
}

export interface TaskWritePayload {
  title: string;
  description: string | null;
  due_at: string | null;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details: unknown;
    requestId?: string | null;
  };
}

export interface TaskListFilterParams {
  is_completed?: boolean;
}