from __future__ import annotations

from datetime import UTC, datetime


def current_timestamp() -> str:
    return datetime.now(UTC).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def normalize_timestamp(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Timestamp must not be empty.")

    if cleaned.endswith("Z"):
        cleaned = f"{cleaned[:-1]}+00:00"

    parsed = datetime.fromisoformat(cleaned)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=UTC)
    else:
        parsed = parsed.astimezone(UTC)

    return parsed.replace(microsecond=0).isoformat().replace("+00:00", "Z")
