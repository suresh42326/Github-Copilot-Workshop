import { getApiBaseUrl } from "./config";
import { ApiClientError, isApiErrorEnvelope } from "./errors";
import type { ApiErrorEnvelope } from "./contracts";

const defaultHeaders = {
  Accept: "application/json",
};

export async function apiRequest<TResponse>(path: string, init: RequestInit = {}): Promise<TResponse> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      ...defaultHeaders,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  if (response.status === 204) {
    return undefined as TResponse;
  }

  const contentType = response.headers.get("content-type") ?? "";
  const hasJsonBody = contentType.includes("application/json");
  const body = hasJsonBody ? await response.json() : null;

  if (!response.ok) {
    const envelope = isApiErrorEnvelope(body)
      ? body
      : {
          error: {
            code: "http_error",
            message: `The request failed with status ${response.status}.`,
            details: body,
            requestId: response.headers.get("X-Request-ID"),
          },
        } satisfies ApiErrorEnvelope;

    throw new ApiClientError(response.status, envelope);
  }

  return body as TResponse;
}