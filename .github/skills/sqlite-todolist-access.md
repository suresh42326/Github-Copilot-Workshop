---
name: sqlite-todolist-access
description: 'SQLite access patterns for the TodoList FastAPI backend, including connection lifecycle, schema initialization, safe writes, and seed-ready queries.'
inspired-by:
  - 'awesome-copilot/skills/sql-optimization/SKILL.md'
---

# SQLite TodoList Access Patterns

Use this skill when generating or editing repository code that opens SQLite connections, initializes the TodoList schema, runs migrations, or seeds task data.

## Scope

- FastAPI dependencies that provide database access.
- Repository or service modules that read and write todo items.
- Startup code that creates tables or applies lightweight initialization.
- Seed scripts for local development and deterministic tests.

## TodoList Data Assumptions

Use a single `tasks` table unless a real feature requires more structure.

- `id`: stable primary key.
- `title`: required short text.
- `description`: optional text.
- `is_completed`: boolean flag stored as `0` or `1`.
- `due_at`: optional ISO 8601 timestamp string.
- `created_at`: required creation timestamp.
- `updated_at`: required last-modified timestamp.

Enable foreign keys even if the first version starts with one table. Do not disable referential integrity to work around migration issues.

## Connection and Dependency Pattern

```python
# BAD
def create_task(payload: dict) -> None:
    conn = sqlite3.connect('todo.db')
    conn.execute(
        f"INSERT INTO tasks (title) VALUES ('{payload['title']}')"
    )
    conn.commit()
    conn.close()

# GOOD
def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect('todo.db')
    connection.row_factory = sqlite3.Row
    connection.execute('PRAGMA foreign_keys = ON')
    return connection


def create_task(connection: sqlite3.Connection, title: str) -> None:
    connection.execute(
        'INSERT INTO tasks (title, is_completed, created_at, updated_at) VALUES (?, ?, ?, ?)',
        (title, 0, current_timestamp(), current_timestamp()),
    )
```

Pass a request-scoped connection or session into repository functions. Do not open ad hoc connections in every handler.

## Schema Initialization Pattern

```python
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
    due_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasks_completed_updated
    ON tasks (is_completed, updated_at DESC);
```

Keep initialization idempotent. Schema setup should be safe to run repeatedly in local development and tests.

## Write Safety Rules

- Always use `?` placeholders with bound parameters.
- Wrap multi-statement writes in explicit transactions.
- Commit after successful writes and roll back on exceptions.
- Normalize timestamps in one helper rather than recomputing date formats per query.
- Convert SQLite rows to response DTOs in one mapping boundary.

```python
# BAD
connection.execute(
    'UPDATE tasks SET is_completed = ' + str(is_completed) + ' WHERE id = ' + str(task_id)
)

# GOOD
connection.execute(
    'UPDATE tasks SET is_completed = ?, updated_at = ? WHERE id = ?',
    (1 if is_completed else 0, current_timestamp(), task_id),
)
```

## Read Query Guidelines

- Select only columns returned by the API contract.
- Support stable ordering for lists, usually `updated_at DESC, id DESC`.
- Add filters incrementally: `is_completed`, search text, due date range.
- Prefer cursor or page metadata patterns before large unbounded lists.

## Seed Data Expectations

Seed scripts should create realistic task states, not placeholder lorem ipsum.

- Include overdue, upcoming, and completed tasks.
- Include empty optional fields and populated optional fields.
- Keep seed runs deterministic so tests and demos are repeatable.
- Separate seed helpers from runtime repository code.

## Checklist

- Connection setup enables row access and foreign keys.
- No interpolated SQL exists in handlers or repositories.
- Schema initialization is idempotent.
- Task list queries use stable ordering.
- Seed data reflects real TodoList scenarios.