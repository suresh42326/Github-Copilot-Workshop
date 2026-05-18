---
name: 'SQLite Safety Guard'
description: 'Blocks destructive SQLite operations and flags unsafe raw-SQL patterns before the Copilot coding agent executes them.'
tags: ['security', 'sqlite', 'preToolUse', 'guardrails']
inspired-by:
  - 'awesome-copilot/hooks/tool-guardian/README.md'
---

# SQLite Safety Guard

Blocks dangerous SQLite operations and risky raw-SQL patterns before a Copilot coding agent executes them. The hook acts as a TodoList-specific safety net for SQLite database files, migrations, and repository edits.

## Overview

TodoList uses SQLite for local persistence. That keeps the stack lightweight, but it also makes destructive commands and weak SQL patterns easy to introduce accidentally. This hook scans tool invocations for high-risk SQLite operations such as dropping tables, deleting database files, disabling foreign keys, or generating interpolated SQL.

## Features

- Blocks `DROP TABLE`, `DROP INDEX`, `DELETE FROM ...;`, and `PRAGMA foreign_keys = OFF` patterns.
- Blocks shell commands that remove `.db` or `.sqlite` files.
- Flags interpolated SQL patterns in edits and commands before they land.
- Supports `warn` and `block` modes.
- Writes JSON Lines logs for auditability.

## Installation

1. Keep the folder under `.github/hooks/sqlite-safety-guard`.
2. Ensure the script is executable in Bash-compatible environments:

   ```bash
   chmod +x .github/hooks/sqlite-safety-guard/guard-sqlite.sh
   ```

3. Register the hook configuration with your Copilot hook setup.
4. Add `.github/logs/` to `.gitignore` if you want to avoid committing local logs.

## Configuration

The hook runs on `preToolUse`:

```json
{
  "version": 1,
  "hooks": {
    "preToolUse": [
      {
        "type": "command",
        "bash": ".github/hooks/sqlite-safety-guard/guard-sqlite.sh",
        "cwd": ".",
        "env": {
          "SQLITE_GUARD_MODE": "block"
        },
        "timeoutSec": 10
      }
    ]
  }
}
```

### Environment Variables

| Variable | Values | Default | Description |
|----------|--------|---------|-------------|
| `SQLITE_GUARD_MODE` | `warn`, `block` | `block` | `block` exits non-zero on dangerous patterns |
| `SKIP_SQLITE_GUARD` | `true` | unset | Disables the hook |
| `SQLITE_GUARD_LOG_DIR` | path | `.github/logs/copilot/sqlite-safety-guard` | Directory for JSON Lines logs |
| `SQLITE_GUARD_ALLOWLIST` | comma-separated | unset | Pattern allowlist for known-safe commands |

## What It Checks

- destructive SQLite DDL and blanket deletes
- commands that remove local database files
- edits or shell commands that disable foreign keys
- interpolated SQL patterns that bypass parameter binding

## Example

### Blocked command

```text
sqlite3 todo.db "DROP TABLE tasks;"
```

### Blocked edit pattern

```python
query = f"SELECT * FROM tasks WHERE id = {task_id}"
```

### Safe pattern

```python
query = 'SELECT id, title FROM tasks WHERE id = ?'
connection.execute(query, (task_id,))
```

## Log Format

Events are written to `.github/logs/copilot/sqlite-safety-guard/guard.log`:

```json
{"timestamp":"2026-05-18T09:35:00Z","event":"sqlite_threat_detected","mode":"block","threat_count":1}
```

## Limitations

- Detection is pattern-based rather than semantic.
- False positives are possible when examples or docs contain blocked strings.
- Bash is required to execute the script in the same style as the reference hook library.