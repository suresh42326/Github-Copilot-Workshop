#!/bin/bash

# inspired-by: awesome-copilot/hooks/tool-guardian/guard-tool.sh

set -euo pipefail

if [[ "${SKIP_CONTRACT_GUARD:-}" == "true" ]]; then
  exit 0
fi

INPUT=$(cat)
MODE="${CONTRACT_GUARD_MODE:-warn}"
LOG_DIR="${CONTRACT_GUARD_LOG_DIR:-.github/logs/copilot/api-contract-guard}"
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

mkdir -p "$LOG_DIR"
LOG_FILE="$LOG_DIR/contract.log"

extract_field() {
  local key="$1"

  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$INPUT" | jq -r --arg key "$key" '.[$key] // empty' 2>/dev/null || true
    return
  fi

  printf '%s' "$INPUT" | grep -oE '"'"$key"'"\s*:\s*"[^"]*"' | head -1 | sed 's/.*:\s*"//;s/"$//'
}

PROMPT_TEXT="$(extract_field promptText)"
if [[ -z "$PROMPT_TEXT" ]]; then
  PROMPT_TEXT="$(extract_field message)"
fi
if [[ -z "$PROMPT_TEXT" ]]; then
  PROMPT_TEXT="$INPUT"
fi

LOWER_PROMPT=$(printf '%s' "$PROMPT_TEXT" | tr '[:upper:]' '[:lower:]')

if ! printf '%s' "$LOWER_PROMPT" | grep -Eq 'todo|task|tasks|frontend|backend|fastapi|react|api|sqlite'; then
  printf '{"timestamp":"%s","event":"contract_guard_skipped","reason":"out_of_scope"}\n' "$TIMESTAMP" >> "$LOG_FILE"
  exit 0
fi

NEEDS_CONTRACT_CONTEXT=0
if printf '%s' "$LOWER_PROMPT" | grep -Eq 'build|create|generate|implement|wire|connect|refactor|update'; then
  NEEDS_CONTRACT_CONTEXT=1
fi

HAS_CONTRACT_CONTEXT=0
if printf '%s' "$LOWER_PROMPT" | grep -Eq 'contract|schema|dto|openapi|error envelope|todolist-domain-contracts|typesafe-api-fetching-react|todolist-backend-architect|todolist-frontend-integration'; then
  HAS_CONTRACT_CONTEXT=1
fi

if [[ "$NEEDS_CONTRACT_CONTEXT" -eq 1 && "$HAS_CONTRACT_CONTEXT" -eq 0 ]]; then
  echo "API Contract Guard: prompt appears to request TodoList code generation without contract context."
  echo "Include the shared task contract, typed API client guidance, and the relevant TodoList agent in the prompt."
  printf '{"timestamp":"%s","event":"contract_guard_warning","mode":"%s","reason":"missing_contract_context"}\n' "$TIMESTAMP" "$MODE" >> "$LOG_FILE"

  if [[ "$MODE" == "block" ]]; then
    exit 1
  fi
fi

printf '{"timestamp":"%s","event":"contract_guard_passed","mode":"%s"}\n' "$TIMESTAMP" "$MODE" >> "$LOG_FILE"
exit 0