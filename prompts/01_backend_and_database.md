---
description: 'Master execution prompt for generating the TodoList FastAPI backend, SQLite schema, seed data, and backend tests.'
inspired-by: none
---

# Prompt 01: Backend and Database

You are building the backend foundation for **TodoList**, a full-stack application described as: **ToDoList to manage tasks**.

Use **FastAPI** for the backend and **SQLite** for persistence. Before generating any code, load and follow the project asset chain in this order:

1. `.github/copilot-instructions.md`
2. `.github/skills/sqlite-todolist-access.md`
3. `.github/skills/python-fastapi-error-handling.md`
4. `.github/skills/todolist-domain-contracts.md`
5. `.github/agents/todolist-backend-architect.agent.md`
6. `.github/agents/todolist-security-testing.agent.md`
7. `.github/hooks/api-contract-guard/README.md`
8. `.github/hooks/sqlite-safety-guard/README.md`

These project assets inherit their conventions from the surveyed `awesome-copilot/` reference library. Preserve that chain while generating implementation code.

## Objective

Generate the complete initial Python backend architecture for TodoList, including:

- FastAPI app structure and startup wiring
- SQLite schema initialization for task management
- request and response models aligned to the TodoList domain contract
- repository and service boundaries
- CRUD and state-transition endpoints
- deterministic seed data for local development
- backend tests for core task workflows and failure handling

## Required Backend Scope

Implement a first-version TodoList backend that supports:

- creating a task
- listing tasks
- retrieving a task by ID
- updating task fields
- marking a task complete
- reopening a task
- deleting a task
- filtering tasks by completion state

Use the canonical task contract from `.github/skills/todolist-domain-contracts.md` unless a stronger implementation reason requires an additive extension.

## Non-Negotiable Rules

- Use FastAPI, not Flask or Django.
- Keep route handlers thin and move business rules into services.
- Keep SQLite access parameterized and aligned with `.github/skills/sqlite-todolist-access.md`.
- Return one consistent JSON error envelope aligned with `.github/skills/python-fastapi-error-handling.md`.
- Do not expose raw SQLite errors or stack traces in API responses.
- Keep schema initialization and seed logic separate from request handling.
- Keep the API contract stable so the frontend prompt can consume it without renaming fields.

## Required Deliverables

Produce or update the backend implementation with:

- an application entrypoint
- routers for task endpoints
- request and response models
- repository or persistence helpers
- service-layer task operations
- SQLite schema initialization or bootstrap module
- seed script or deterministic seed helper
- backend test suite covering happy paths and known failures
- concise README or inline developer notes if setup steps are not obvious

## Endpoint Expectations

Use clear task-oriented endpoints. A good default set is:

```text
POST   /tasks
GET    /tasks
GET    /tasks/{task_id}
PATCH  /tasks/{task_id}
POST   /tasks/{task_id}/complete
POST   /tasks/{task_id}/reopen
DELETE /tasks/{task_id}
```

If you choose a different endpoint shape, justify it briefly and keep the resulting contract easy for a React client to consume.

## Data and Schema Expectations

At minimum, support these task fields:

- `id`
- `title`
- `description`
- `is_completed`
- `due_at`
- `created_at`
- `updated_at`

Use additive, idempotent SQLite initialization and create indexes only for real access patterns.

## Testing Expectations

Add backend tests for:

- successful task creation
- task listing with stable ordering
- task updates
- complete and reopen flows
- missing-record behavior
- validation failures
- SQLite-related error normalization where practical

Keep tests deterministic and seed known data instead of depending on ambient local state.

## Security and Hook Expectations

- Apply the review posture from `.github/agents/todolist-security-testing.agent.md` while implementing.
- Respect `.github/hooks/sqlite-safety-guard/README.md` when editing SQL or DB tooling.
- Respect `.github/hooks/api-contract-guard/README.md` when defining response models and filter/query semantics.

## Output Requirements

When finished, summarize:

- backend file structure created
- final task DTO shape
- endpoint list
- seed data behavior
- tests added
- any open architectural decisions the frontend phase must honor

Do not start the frontend in this phase. The main deliverable is a clean, testable FastAPI + SQLite backend contract for TodoList.