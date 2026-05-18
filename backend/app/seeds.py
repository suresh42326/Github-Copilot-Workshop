from __future__ import annotations

from sqlite3 import Connection

from app.db import get_connection, initialize_database
from app.repositories import TaskRepository
from app.settings import Settings


SEED_TASKS = (
    {
        "title": "Write release notes",
        "description": "Summarize the completed backend foundation work.",
        "is_completed": 1,
        "due_at": "2026-05-16T09:00:00Z",
        "created_at": "2026-05-15T08:30:00Z",
        "updated_at": "2026-05-16T12:00:00Z",
    },
    {
        "title": "Review seeded API contract",
        "description": None,
        "is_completed": 0,
        "due_at": "2026-05-19T14:00:00Z",
        "created_at": "2026-05-18T09:00:00Z",
        "updated_at": "2026-05-18T09:00:00Z",
    },
    {
        "title": "Prepare demo environment",
        "description": "Check SQLite file path and FastAPI startup wiring.",
        "is_completed": 0,
        "due_at": "2026-05-20T10:00:00Z",
        "created_at": "2026-05-18T08:45:00Z",
        "updated_at": "2026-05-18T08:45:00Z",
    },
)


def seed_tasks_if_empty(connection: Connection) -> int:
    repository = TaskRepository(connection)
    if repository.count_tasks() > 0:
        return 0

    with connection:
        for task in SEED_TASKS:
            connection.execute(
                """
                INSERT INTO tasks (title, description, is_completed, due_at, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    task["title"],
                    task["description"],
                    task["is_completed"],
                    task["due_at"],
                    task["created_at"],
                    task["updated_at"],
                ),
            )

    return len(SEED_TASKS)


def main() -> None:
    settings = Settings.from_env()
    connection = get_connection(settings.database_path)
    try:
        initialize_database(connection)
        seed_tasks_if_empty(connection)
    finally:
        connection.close()


if __name__ == "__main__":
    main()
