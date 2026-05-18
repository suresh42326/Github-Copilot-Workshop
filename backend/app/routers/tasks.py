from __future__ import annotations

import sqlite3
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query

from app.db import get_db_connection
from app.models import TaskCreate, TaskListResponse, TaskResponse, TaskUpdate
from app.repositories import TaskRepository
from app.services import TaskService


router = APIRouter(prefix="/tasks", tags=["tasks"])

TaskId = Annotated[int, Path(ge=1)]


def get_task_service(connection: Annotated[sqlite3.Connection, Depends(get_db_connection)]) -> TaskService:
    return TaskService(TaskRepository(connection))


@router.post("", response_model=TaskResponse, status_code=201)
def create_task(payload: TaskCreate, service: Annotated[TaskService, Depends(get_task_service)]) -> TaskResponse:
    return TaskResponse.model_validate(service.create_task(payload))


@router.get("", response_model=TaskListResponse)
def list_tasks(
    service: Annotated[TaskService, Depends(get_task_service)],
    is_completed: bool | None = Query(default=None),
) -> TaskListResponse:
    items = [TaskResponse.model_validate(task) for task in service.list_tasks(is_completed=is_completed)]
    return TaskListResponse(items=items)


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(task_id: TaskId, service: Annotated[TaskService, Depends(get_task_service)]) -> TaskResponse:
    return TaskResponse.model_validate(service.get_task(task_id=task_id))


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: TaskId,
    payload: TaskUpdate,
    service: Annotated[TaskService, Depends(get_task_service)],
) -> TaskResponse:
    return TaskResponse.model_validate(service.update_task(task_id=task_id, payload=payload))


@router.post("/{task_id}/complete", response_model=TaskResponse)
def complete_task(task_id: TaskId, service: Annotated[TaskService, Depends(get_task_service)]) -> TaskResponse:
    return TaskResponse.model_validate(service.complete_task(task_id=task_id))


@router.post("/{task_id}/reopen", response_model=TaskResponse)
def reopen_task(task_id: TaskId, service: Annotated[TaskService, Depends(get_task_service)]) -> TaskResponse:
    return TaskResponse.model_validate(service.reopen_task(task_id=task_id))


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: TaskId, service: Annotated[TaskService, Depends(get_task_service)]) -> None:
    service.delete_task(task_id=task_id)
