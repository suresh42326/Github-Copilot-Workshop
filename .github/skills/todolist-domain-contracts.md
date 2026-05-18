---
name: todolist-domain-contracts
description: 'Shared TodoList domain rules for task entities, filtering semantics, timestamps, and frontend-backend contract alignment.'
inspired-by: none
---

# TodoList Domain Contracts

Use this skill whenever a change touches API models, database schema, seed data, or frontend task rendering. This is the shared contract layer for the TodoList domain.

## Canonical Task Shape

Use one canonical task entity across backend and frontend boundaries.

```json
{
  "id": 1,
  "title": "Write release notes",
  "description": "Summarize the work completed this sprint.",
  "is_completed": false,
  "due_at": "2026-05-20T09:00:00Z",
  "created_at": "2026-05-18T09:00:00Z",
  "updated_at": "2026-05-18T09:15:00Z"
}
```

## Field Semantics

- `id` is server-assigned and immutable.
- `title` is required, trimmed, and meaningful enough for list display.
- `description` is optional and may be `null`.
- `is_completed` is the source of truth for task status.
- `due_at` is optional and uses ISO 8601 strings when present.
- `created_at` and `updated_at` are server-generated timestamps.

## Request Rules

### Create Task

- Required: `title`.
- Optional: `description`, `due_at`.
- Forbidden: client-supplied `id`, `created_at`, `updated_at`.

### Update Task

- Allow partial updates only if the API explicitly models partials.
- Preserve unchanged fields when applying updates.
- Update `updated_at` on every successful write.

### List Tasks

If filtering is implemented, keep parameter names stable.

- `is_completed`: boolean filter.
- `search`: title or description search text.
- `due_before` or `due_after`: optional date filtering.

## Response Rules

- Return one task object for single-record reads and writes.
- Return a predictable collection shape for list endpoints.
- If pagination is added, include metadata explicitly instead of overloading headers.
- Error responses must follow the shared error envelope from the FastAPI error-handling skill.

## Alignment Rules

- Do not introduce frontend-only fields into API DTOs.
- Do not change data types between persistence, API, and client layers.
- Any contract change requires backend schema, response models, client types, and prompt guidance to move together.
- Seed data and tests must use the same field names and semantics as production code.

## Checklist

- Task DTO shape is identical across backend and frontend boundaries.
- Optional fields are explicitly nullable or omitted by design.
- Server-generated fields are not accepted from the client.
- Filtering names and timestamp formats remain stable.
- Tests and seed scripts use the same task contract.