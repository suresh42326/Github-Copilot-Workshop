from __future__ import annotations

import sqlite3
from typing import Callable, TypeVar

from app.errors import DatabaseError, NotFoundError
from app.models import TaskCreate, TaskUpdate
from app.repositories import TaskRepository
from app.time_utils import current_timestamp


TaskPayload = dict[str, object]
T = TypeVar("T")


class TaskService:
    def __init__(self, repository: TaskRepository) -> None:
        self.repository = repository

    def create_task(self, payload: TaskCreate) -> TaskPayload:
        timestamp = current_timestamp()
        return self._guard_database_error(
            lambda: self.repository.create_task(
                title=payload.title,
                description=payload.description,
                due_at=payload.due_at,
                created_at=timestamp,
                updated_at=timestamp,
            )
        )

    def list_tasks(self, *, is_completed: bool | None) -> list[TaskPayload]:
        return self._guard_database_error(lambda: self.repository.list_tasks(is_completed=is_completed))

    def get_task(self, *, task_id: int) -> TaskPayload:
        task = self._guard_database_error(lambda: self.repository.get_task(task_id=task_id))
        if task is None:
            raise NotFoundError(f"Task {task_id} was not found.")
        return task

    def update_task(self, *, task_id: int, payload: TaskUpdate) -> TaskPayload:
        current_task = self.get_task(task_id=task_id)
        updated_task = self._guard_database_error(
            lambda: self.repository.update_task(
                task_id=task_id,
                title=payload.title if "title" in payload.model_fields_set else str(current_task["title"]),
                description=(
                    payload.description if "description" in payload.model_fields_set else current_task["description"]
                ),
                due_at=payload.due_at if "due_at" in payload.model_fields_set else current_task["due_at"],
                updated_at=current_timestamp(),
            )
        )
        if updated_task is None:
            raise NotFoundError(f"Task {task_id} was not found.")
        return updated_task

    def complete_task(self, *, task_id: int) -> TaskPayload:
        self.get_task(task_id=task_id)
        task = self._guard_database_error(
            lambda: self.repository.set_completion(task_id=task_id, is_completed=True, updated_at=current_timestamp())
        )
        if task is None:
            raise NotFoundError(f"Task {task_id} was not found.")
        return task

    def reopen_task(self, *, task_id: int) -> TaskPayload:
        self.get_task(task_id=task_id)
        task = self._guard_database_error(
            lambda: self.repository.set_completion(task_id=task_id, is_completed=False, updated_at=current_timestamp())
        )
        if task is None:
            raise NotFoundError(f"Task {task_id} was not found.")
        return task

    def delete_task(self, *, task_id: int) -> None:
        self.get_task(task_id=task_id)
        deleted = self._guard_database_error(lambda: self.repository.delete_task(task_id=task_id))
        if not deleted:
            raise NotFoundError(f"Task {task_id} was not found.")

    def _guard_database_error(self, operation: Callable[[], T]) -> T:
        try:
            return operation()
        except sqlite3.IntegrityError as exc:
            raise DatabaseError("The task could not be persisted.") from exc
        except sqlite3.OperationalError as exc:
            raise DatabaseError("The task store is temporarily unavailable.") from exc
