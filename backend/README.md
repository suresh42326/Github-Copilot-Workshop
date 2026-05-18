# TodoList Backend

FastAPI and SQLite backend for the TodoList workshop project.

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -e .[test]
```

## Run the API

```bash
uvicorn app.main:app --reload
```

The API stores data in `backend/data/todolist.db` by default.

## Seed local data

Run deterministic seed data into an empty database:

```bash
python -m app.seeds
```

Or start the API with automatic startup seeding enabled:

```bash
set TODO_SEED_ON_STARTUP=true
uvicorn app.main:app --reload
```

## Test

```bash
pytest
```

## Contract summary

- Task fields: `id`, `title`, `description`, `is_completed`, `due_at`, `created_at`, `updated_at`
- List shape: `{ "items": [...] }`
- Error shape: `{ "error": { "code", "message", "details", "requestId" } }`
