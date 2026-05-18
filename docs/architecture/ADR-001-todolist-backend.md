# ADR-001: TodoList Backend Foundation

## Status

Accepted

## Context

TodoList needs an initial backend that is easy to test, safe to evolve, and aligned to a stable React-facing API contract. The repository did not contain an existing backend implementation.

## Decision Drivers

- Keep the HTTP contract stable across backend and frontend phases.
- Separate route translation, domain rules, and SQLite access.
- Keep schema initialization additive and idempotent.
- Normalize SQLite and validation failures behind one error envelope.

## Options Considered

1. Put all logic in FastAPI route handlers.
2. Use a small layered structure with routers, services, and repositories.
3. Introduce an ORM and migration framework in the first iteration.

## Decision

Use a small layered backend inside `backend/` with this flow:

`FastAPI router -> service -> repository -> SQLite`

The first iteration uses one `tasks` table, one list response shape, one error envelope, and explicit state-transition endpoints for completion and reopening.

## Consequences

- The frontend can rely on stable task DTO names and predictable error payloads.
- Database access stays parameterized and isolated from HTTP concerns.
- Tests can target the API via an in-process FastAPI client against a temporary SQLite file.
- If pagination, search, or multi-user support is added later, those should extend the current contract rather than replace it.

## Migration Impact

The current schema is additive and idempotent. Future changes should preserve existing task fields and prefer additive migrations over destructive rebuilds.