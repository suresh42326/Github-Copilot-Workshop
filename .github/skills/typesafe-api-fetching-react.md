---
name: typesafe-api-fetching-react
description: 'Type-safe React API access for TodoList, including shared DTOs, fetch normalization, pending states, and contract alignment with FastAPI responses.'
inspired-by:
  - 'awesome-copilot/skills/react19-source-patterns/SKILL.md'
---

# Type-Safe React API Fetching

Use this skill when building React components, hooks, or client modules that call the TodoList FastAPI backend.

## Contract Rules

- Define request and response types before wiring components.
- Keep API types close to the client boundary and map them to UI view models only when needed.
- Match backend field names exactly. Do not silently remap `is_completed` to another shape in random components.
- Normalize error envelopes once and reuse them across hooks and views.

## Client Boundary Pattern

```typescript
// BAD
export async function createTask(title: string) {
  const response = await fetch('http://localhost:8000/tasks', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });

  if (!response.ok) {
    throw new Error('Something went wrong');
  }

  return response.json();
}

// GOOD
export interface TaskDto {
  id: number;
  title: string;
  description: string | null;
  is_completed: boolean;
  due_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details: unknown;
    requestId?: string;
  };
}

export async function apiRequest<TResponse>(input: RequestInfo, init?: RequestInit): Promise<TResponse> {
  const response = await fetch(input, {
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    const errorBody = (await response.json()) as ApiErrorEnvelope;
    throw new Error(errorBody.error.message);
  }

  return (await response.json()) as TResponse;
}
```

Keep the generic fetch helper small. Put feature-specific request builders in dedicated task modules.

## UI State Rules

- Expose `idle`, `loading`, `success`, and `error` states deliberately.
- Do not hide network calls inside presentational components.
- Prefer one reusable task query hook and one reusable mutation hook set over ad hoc fetches.
- If optimistic updates are used, keep rollback behavior explicit.

## Integration Rules

- The frontend must consume the backend contract produced in the backend phase without inventing extra fields.
- Use shared filter and sort parameter names from the API contract.
- Keep dates as ISO strings at the boundary, then derive display-only formatting in the UI.
- Surface backend validation failures near the relevant form field or action.

## Anti-Patterns

- Hard-coded URLs inside components.
- `any` for API payloads.
- Separate error parsing logic in every component.
- Mixing snake_case and camelCase inside raw DTO objects.

## Checklist

- Every API function has explicit request and response typing.
- Error envelopes are parsed in one place.
- Components receive already-normalized data.
- Client-side mutations preserve backend field names and semantics.
- Pending and failure states are visible in the UI.