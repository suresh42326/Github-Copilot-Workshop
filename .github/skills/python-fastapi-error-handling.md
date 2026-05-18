---
name: python-fastapi-error-handling
description: 'Unified FastAPI error handling for TodoList, including validation failures, missing records, SQLite faults, and consistent JSON error envelopes.'
inspired-by: none
---

# FastAPI TodoList Error Handling

Use this skill when creating or editing FastAPI route handlers, service functions, middleware, or exception handlers for the TodoList backend.

## Objectives

- Keep error responses consistent across all endpoints.
- Distinguish user errors, domain errors, and infrastructure errors.
- Convert SQLite exceptions into stable API-level failure codes.
- Keep internal details in logs, not in response payloads.

## Error Categories

Use a small, predictable taxonomy.

- `validation_error`: malformed payloads, invalid query parameters, missing required fields.
- `not_found`: task ID does not exist.
- `conflict`: uniqueness or state-transition conflicts.
- `database_error`: SQLite lock issues, constraint failures not mapped to a cleaner code, unexpected persistence faults.
- `internal_error`: unhandled exceptions.

## Response Envelope

Return a consistent shape for non-success responses.

```json
{
  "error": {
    "code": "not_found",
    "message": "Task 42 was not found.",
    "details": null,
    "requestId": "optional-correlation-id"
  }
}
```

Use `details` only for safe validation context. Do not expose raw SQLite strings, stack traces, SQL statements, or filesystem paths.

## Route and Service Split

```python
# BAD
@router.put('/tasks/{task_id}')
def update_task(task_id: int, payload: TaskUpdate) -> dict:
    try:
        connection = sqlite3.connect('todo.db')
        row = connection.execute(
            'UPDATE tasks SET title = ? WHERE id = ? RETURNING *',
            (payload.title, task_id),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail='missing')
        return dict(row)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

# GOOD
@router.put('/tasks/{task_id}', response_model=TaskResponse)
def update_task(task_id: int, payload: TaskUpdate, service: TaskService = Depends(get_task_service)) -> TaskResponse:
    return service.update_task(task_id=task_id, payload=payload)
```

Keep HTTP translation at the route boundary and error mapping inside explicit exception handlers.

## Exception Mapping Pattern

```python
class TaskNotFoundError(Exception):
    pass


class TaskConflictError(Exception):
    pass


class PersistenceError(Exception):
    pass
```

- Map `TaskNotFoundError` to `404`.
- Map `TaskConflictError` to `409`.
- Map `sqlite3.IntegrityError` or wrapped persistence faults to `400` or `409` based on the violated rule.
- Map unexpected exceptions to `500` with a generic message.

## Logging Rules

- Log unexpected exceptions with request context.
- Include task IDs, route names, and safe correlation IDs where available.
- Do not log whole request bodies if they may contain sensitive content.
- Log retries or lock-handling behavior for SQLite contention.

## SQLite-Specific Guidance

- Treat `sqlite3.IntegrityError` as a known failure path.
- Treat `sqlite3.OperationalError` from locks or unavailable files as recoverable infrastructure failures when possible.
- Roll back transactions before re-raising mapped persistence errors.
- Return stable API codes even when SQLite messages vary by environment.

## Checklist

- Every endpoint has an explicit response model.
- Expected domain errors have named exceptions.
- Error payloads follow one JSON envelope.
- Raw exception messages are not returned to clients.
- SQLite exceptions are normalized before leaving the service layer.