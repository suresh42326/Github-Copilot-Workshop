from __future__ import annotations

import sqlite3


LIST_TASKS_SQL = "SELECT id, title, description, is_completed, due_at, created_at, updated_at FROM tasks ORDER BY updated_at DESC, id DESC"
LIST_TASKS_BY_COMPLETION_SQL = (
    "SELECT id, title, description, is_completed, due_at, created_at, updated_at "
    "FROM tasks WHERE is_completed = ? ORDER BY updated_at DESC, id DESC"
)
GET_TASK_SQL = "SELECT id, title, description, is_completed, due_at, created_at, updated_at FROM tasks WHERE id = ?"


def map_task_row(row: sqlite3.Row) -> dict[str, object]:
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "is_completed": bool(row["is_completed"]),
        "due_at": row["due_at"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


class TaskRepository:
    def __init__(self, connection: sqlite3.Connection) -> None:
        self.connection = connection

    def count_tasks(self) -> int:
        row = self.connection.execute("SELECT COUNT(*) AS count FROM tasks").fetchone()
        return 0 if row is None else int(row["count"])

    def create_task(
        self,
        *,
        title: str,
        description: str | None,
        due_at: str | None,
        created_at: str,
        updated_at: str,
    ) -> dict[str, object]:
        with self.connection:
            cursor = self.connection.execute(
                """
                INSERT INTO tasks (title, description, is_completed, due_at, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (title, description, 0, due_at, created_at, updated_at),
            )

        return self.get_task(task_id=int(cursor.lastrowid))

    def list_tasks(self, *, is_completed: bool | None) -> list[dict[str, object]]:
        if is_completed is None:
            rows = self.connection.execute(LIST_TASKS_SQL).fetchall()
        else:
            rows = self.connection.execute(
                LIST_TASKS_BY_COMPLETION_SQL,
                (1 if is_completed else 0,),
            ).fetchall()

        return [map_task_row(row) for row in rows]

    def get_task(self, *, task_id: int) -> dict[str, object] | None:
        row = self.connection.execute(
            GET_TASK_SQL,
            (task_id,),
        ).fetchone()
        if row is None:
            return None
        return map_task_row(row)

    def update_task(
        self,
        *,
        task_id: int,
        title: str,
        description: str | None,
        due_at: str | None,
        updated_at: str,
    ) -> dict[str, object] | None:
        with self.connection:
            cursor = self.connection.execute(
                """
                UPDATE tasks
                SET title = ?, description = ?, due_at = ?, updated_at = ?
                WHERE id = ?
                """,
                (title, description, due_at, updated_at, task_id),
            )

        if cursor.rowcount == 0:
            return None
        return self.get_task(task_id=task_id)

    def set_completion(self, *, task_id: int, is_completed: bool, updated_at: str) -> dict[str, object] | None:
        with self.connection:
            cursor = self.connection.execute(
                "UPDATE tasks SET is_completed = ?, updated_at = ? WHERE id = ?",
                (1 if is_completed else 0, updated_at, task_id),
            )

        if cursor.rowcount == 0:
            return None
        return self.get_task(task_id=task_id)

    def delete_task(self, *, task_id: int) -> bool:
        with self.connection:
            cursor = self.connection.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
        return cursor.rowcount > 0
