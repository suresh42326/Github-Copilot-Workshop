#!/bin/bash

# inspired-by: awesome-copilot/hooks/tool-guardian/guard-tool.sh

set -euo pipefail

if [[ "${SKIP_SQLITE_GUARD:-}" == "true" ]]; then
  exit 0
fi

INPUT=$(cat)
MODE="${SQLITE_GUARD_MODE:-block}"
LOG_DIR="${SQLITE_GUARD_LOG_DIR:-.github/logs/copilot/sqlite-safety-guard}"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

mkdir -p "$LOG_DIR"
LOG_FILE="$LOG_DIR/guard.log"

TOOL_NAME=""
TOOL_INPUT=""

if command -v jq >/dev/null 2>&1; then
  TOOL_NAME=$(printf '%s' "$INPUT" | jq -r '.toolName // empty' 2>/dev/null || echo "")
  TOOL_INPUT=$(printf '%s' "$INPUT" | jq -r '.toolInput // empty' 2>/dev/null || echo "")
fi

if [[ -z "$TOOL_NAME" ]]; then
  TOOL_NAME=$(printf '%s' "$INPUT" | grep -oE '"toolName"\s*:\s*"[^"]*"' | head -1 | sed 's/.*"toolName"\s*:\s*"//;s/"$//')
fi

if [[ -z "$TOOL_INPUT" ]]; then
  TOOL_INPUT=$(printf '%s' "$INPUT" | grep -oE '"toolInput"\s*:\s*"[^"]*"' | head -1 | sed 's/.*"toolInput"\s*:\s*"//;s/"$//')
fi

COMBINED="${TOOL_NAME} ${TOOL_INPUT}"

ALLOWLIST=()
if [[ -n "${SQLITE_GUARD_ALLOWLIST:-}" ]]; then
  IFS=',' read -ra ALLOWLIST <<< "$SQLITE_GUARD_ALLOWLIST"
fi

is_allowlisted() {
  local text="$1"
  for pattern in "${ALLOWLIST[@]}"; do
    pattern=$(printf '%s' "$pattern" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
    [[ -z "$pattern" ]] && continue
    if [[ "$text" == *"$pattern"* ]]; then
      return 0
    fi
  done
  return 1
}

if [[ ${#ALLOWLIST[@]} -gt 0 ]] && is_allowlisted "$COMBINED"; then
  printf '{"timestamp":"%s","event":"sqlite_guard_skipped","reason":"allowlisted"}\n' "$TIMESTAMP" >> "$LOG_FILE"
  exit 0
fi

PATTERNS=(
  "destructive_sql:::critical:::DROP TABLE:::Use additive migrations instead of dropping tables"
  "destructive_sql:::critical:::DROP INDEX:::Remove indexes only through reviewed migrations"
  "destructive_sql:::high:::DELETE FROM [a-zA-Z_]+ *;:::Add a WHERE clause or use explicit seed reset logic"
  "sqlite_integrity:::critical:::PRAGMA foreign_keys *= *OFF:::Keep SQLite foreign keys enabled"
  "database_file_ops:::critical:::(rm|del).*(\\.db|\\.sqlite):::Back up or migrate the database file instead of deleting it"
  "raw_sql_interpolation:::high:::(SELECT|INSERT|UPDATE|DELETE)[^\n\r]*\{[^\}]+\}:::Use bound parameters instead of interpolated SQL"
  "raw_sql_interpolation:::high:::(SELECT|INSERT|UPDATE|DELETE)[^\n\r]*%s:::Use SQLite placeholders with bound parameters, not string formatting"
)

THREATS=()
THREAT_COUNT=0

for entry in "${PATTERNS[@]}"; do
  category="${entry%%:::*}"
  rest="${entry#*:::}"
  severity="${rest%%:::*}"
  rest="${rest#*:::}"
  regex="${rest%%:::*}"
  suggestion="${rest#*:::}"

  if printf '%s\n' "$COMBINED" | grep -qiE "$regex" 2>/dev/null; then
    match=$(printf '%s\n' "$COMBINED" | grep -oiE "$regex" 2>/dev/null | head -1)
    THREATS+=("${category}\t${severity}\t${match}\t${suggestion}")
    THREAT_COUNT=$((THREAT_COUNT + 1))
  fi
done

if [[ "$THREAT_COUNT" -gt 0 ]]; then
  echo "SQLite Safety Guard: $THREAT_COUNT threat(s) detected."
  printf '{"timestamp":"%s","event":"sqlite_threat_detected","mode":"%s","threat_count":%d}\n' "$TIMESTAMP" "$MODE" "$THREAT_COUNT" >> "$LOG_FILE"
  for threat in "${THREATS[@]}"; do
    IFS=$'\t' read -r category severity match suggestion <<< "$threat"
    echo "- ${category} (${severity}): ${match}"
    echo "  Suggestion: ${suggestion}"
  done

  if [[ "$MODE" == "block" ]]; then
    exit 1
  fi
fi

printf '{"timestamp":"%s","event":"sqlite_guard_passed","mode":"%s"}\n' "$TIMESTAMP" "$MODE" >> "$LOG_FILE"
exit 0