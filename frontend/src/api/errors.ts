import type { ApiErrorEnvelope } from "./contracts";

const knownFieldNames = ["title", "description", "due_at"] as const;

export type TaskFieldName = (typeof knownFieldNames)[number];
export type FieldErrors = Partial<Record<TaskFieldName, string>>;

export interface NormalizedApiError {
  code: string;
  message: string;
  details: unknown;
  requestId?: string | null;
  fieldErrors: FieldErrors;
}

export class ApiClientError extends Error implements NormalizedApiError {
  code: string;
  details: unknown;
  requestId?: string | null;
  status: number;
  fieldErrors: FieldErrors;

  constructor(status: number, envelope: ApiErrorEnvelope) {
    super(envelope.error.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = envelope.error.code;
    this.details = envelope.error.details;
    this.requestId = envelope.error.requestId;
    this.fieldErrors = extractFieldErrors(envelope.error.details);
  }
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (error instanceof Error) {
    return {
      code: "network_error",
      message: error.message || "A network error occurred.",
      details: null,
      requestId: null,
      fieldErrors: {},
    };
  }

  return {
    code: "unknown_error",
    message: "An unexpected error occurred.",
    details: null,
    requestId: null,
    fieldErrors: {},
  };
}

export function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  if (!candidate.error || typeof candidate.error !== "object") {
    return false;
  }

  const error = candidate.error as Record<string, unknown>;
  return typeof error.code === "string" && typeof error.message === "string" && "details" in error;
}

function extractFieldErrors(details: unknown): FieldErrors {
  if (!Array.isArray(details)) {
    return {};
  }

  return details.reduce<FieldErrors>((errors, item) => {
    if (!item || typeof item !== "object") {
      return errors;
    }

    const detail = item as Record<string, unknown>;
    if (typeof detail.field !== "string" || typeof detail.message !== "string") {
      return errors;
    }

    const fieldName = findFieldName(detail.field);
    if (fieldName) {
      errors[fieldName] = detail.message;
    }

    return errors;
  }, {});
}

function findFieldName(path: string): TaskFieldName | null {
  for (const fieldName of knownFieldNames) {
    if (path === fieldName || path.endsWith(`.${fieldName}`)) {
      return fieldName;
    }
  }

  return null;
}