from __future__ import annotations

import sqlite3

from app.db import get_connection, initialize_database
from app.repositories import TaskRepository
from app.seeds import seed_tasks_if_empty


def test_create_task_returns_canonical_task_shape(client) -> None:
    response = client.post(
        "/tasks",
        json={
            "title": "Ship backend",
            "description": "Finalize FastAPI app structure.",
            "due_at": "2026-05-22T10:00:00Z",
        },
    )

    assert response.status_code == 201
    payload = response.json()
    assert payload["id"] == 1
    assert payload["title"] == "Ship backend"
    assert payload["description"] == "Finalize FastAPI app structure."
    assert payload["is_completed"] is False
    assert payload["due_at"] == "2026-05-22T10:00:00Z"
    assert payload["created_at"].endswith("Z")
    assert payload["updated_at"].endswith("Z")


def test_cors_allows_frontend_dev_origin(client) -> None:
    response = client.options(
        "/tasks",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_list_tasks_uses_stable_ordering_and_completion_filter(client, settings) -> None:
    connection = get_connection(settings.database_path)
    try:
        initialize_database(connection)
        seeded = seed_tasks_if_empty(connection)
        assert seeded == 3
    finally:
        connection.close()

    list_response = client.get("/tasks")
    assert list_response.status_code == 200
    items = list_response.json()["items"]
    assert [item["title"] for item in items] == [
        "Review seeded API contract",
        "Prepare demo environment",
        "Write release notes",
    ]

    filtered_response = client.get("/tasks", params={"is_completed": False})
    assert filtered_response.status_code == 200
    filtered_items = filtered_response.json()["items"]
    assert [item["title"] for item in filtered_items] == [
        "Review seeded API contract",
        "Prepare demo environment",
    ]


def test_update_task_preserves_unspecified_fields(client) -> None:
    create_response = client.post("/tasks", json={"title": "Original title", "description": "Keep this"})
    task_id = create_response.json()["id"]

    update_response = client.patch(f"/tasks/{task_id}", json={"title": "Updated title"})

    assert update_response.status_code == 200
    payload = update_response.json()
    assert payload["title"] == "Updated title"
    assert payload["description"] == "Keep this"
    assert payload["is_completed"] is False


def test_complete_and_reopen_task_flows(client) -> None:
    create_response = client.post("/tasks", json={"title": "Toggle task"})
    task_id = create_response.json()["id"]

    complete_response = client.post(f"/tasks/{task_id}/complete")
    assert complete_response.status_code == 200
    assert complete_response.json()["is_completed"] is True

    reopen_response = client.post(f"/tasks/{task_id}/reopen")
    assert reopen_response.status_code == 200
    assert reopen_response.json()["is_completed"] is False


def test_missing_record_returns_not_found_envelope(client) -> None:
    response = client.get("/tasks/999")

    assert response.status_code == 404
    payload = response.json()["error"]
    assert payload["code"] == "not_found"
    assert payload["message"] == "Task 999 was not found."
    assert payload["requestId"] is not None


def test_validation_failure_returns_stable_error_envelope(client) -> None:
    response = client.post("/tasks", json={"title": "   ", "due_at": "not-a-timestamp"})

    assert response.status_code == 422
    payload = response.json()["error"]
    assert payload["code"] == "validation_error"
    assert payload["message"] == "The request payload is invalid."
    assert len(payload["details"]) >= 1


def test_patch_requires_at_least_one_field(client) -> None:
    create_response = client.post("/tasks", json={"title": "No-op patch guard"})
    task_id = create_response.json()["id"]

    response = client.patch(f"/tasks/{task_id}", json={})

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_delete_task_returns_204_and_removes_record(client) -> None:
    create_response = client.post("/tasks", json={"title": "Delete me"})
    task_id = create_response.json()["id"]

    delete_response = client.delete(f"/tasks/{task_id}")
    assert delete_response.status_code == 204
    assert delete_response.content == b""

    get_response = client.get(f"/tasks/{task_id}")
    assert get_response.status_code == 404


def test_sqlite_operational_error_is_normalized(client, monkeypatch) -> None:
    def raise_operational_error(self, *, is_completed):
        raise sqlite3.OperationalError("database is locked")

    monkeypatch.setattr(TaskRepository, "list_tasks", raise_operational_error)

    response = client.get("/tasks")

    assert response.status_code == 500
    payload = response.json()["error"]
    assert payload["code"] == "database_error"
    assert payload["message"] == "The task store is temporarily unavailable."
    assert "locked" not in payload["message"]
