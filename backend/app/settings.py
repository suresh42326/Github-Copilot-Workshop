from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


def _parse_bool(value: str | None, *, default: bool) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_csv(value: str | None, *, default: tuple[str, ...]) -> tuple[str, ...]:
    if value is None:
        return default

    items = tuple(part.strip() for part in value.split(",") if part.strip())
    return items or default


@dataclass(slots=True)
class Settings:
    app_name: str
    database_path: str
    seed_on_startup: bool
    cors_origins: tuple[str, ...]

    @classmethod
    def from_env(cls) -> "Settings":
        backend_root = Path(__file__).resolve().parents[1]
        default_database_path = backend_root / "data" / "todolist.db"
        return cls(
            app_name=os.getenv("TODO_APP_NAME", "TodoList API"),
            database_path=os.getenv("TODO_DATABASE_PATH", str(default_database_path)),
            seed_on_startup=_parse_bool(os.getenv("TODO_SEED_ON_STARTUP"), default=False),
            cors_origins=_parse_csv(
                os.getenv("TODO_CORS_ORIGINS"),
                default=("http://localhost:5173", "http://127.0.0.1:5173"),
            ),
        )
