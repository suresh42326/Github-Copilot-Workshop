---
name: 'API Contract Guard'
description: 'Checks prompt submissions for TodoList frontend-backend contract awareness before code generation starts.'
tags: ['guardrails', 'contracts', 'userPromptSubmitted', 'fastapi', 'react']
inspired-by:
  - 'awesome-copilot/hooks/tool-guardian/README.md'
---

# API Contract Guard

Checks prompt submissions for TodoList contract awareness before a Copilot coding session turns them into backend or frontend code. The hook does not rewrite prompts; it warns or blocks when generation requests ignore the shared contract assets.

## Overview

FastAPI and React work quickly only when they share the same DTOs, error envelopes, and filter semantics. This hook inspects the submitted prompt text and looks for code-generation requests that mention frontend, backend, tasks, API, or schema changes without also referencing contract-oriented guidance.

It is designed to keep the inheritance chain intact:

- `awesome-copilot/` reference assets
- project-level `.github/` instructions, skills, agents, and hooks
- task execution prompts under `prompts/`

## Features

- Warns when a prompt requests TodoList code generation without mentioning contract alignment.
- Encourages use of `.github/skills/todolist-domain-contracts.md` and `.github/skills/typesafe-api-fetching-react.md`.
- Encourages use of `.github/agents/todolist-backend-architect.agent.md` or `.github/agents/todolist-frontend-integration.agent.md` where relevant.
- Supports `warn` and `block` modes.
- Writes JSON Lines logs for later review.

## Installation

1. Keep this folder under `.github/hooks/api-contract-guard`.
2. Ensure the script is executable in Bash-compatible environments:

   ```bash
   chmod +x .github/hooks/api-contract-guard/validate-contract.sh
   ```

3. Register the hook configuration with your Copilot hook setup.
4. Add `.github/logs/` to `.gitignore` if you want local-only hook logs.

## Configuration

The hook runs on `userPromptSubmitted`:

```json
{
  "version": 1,
  "hooks": {
    "userPromptSubmitted": [
      {
        "type": "command",
        "bash": ".github/hooks/api-contract-guard/validate-contract.sh",
        "cwd": ".",
        "env": {
          "CONTRACT_GUARD_MODE": "warn"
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
| `CONTRACT_GUARD_MODE` | `warn`, `block` | `warn` | `warn` prints guidance; `block` exits non-zero when requirements are missing |
| `SKIP_CONTRACT_GUARD` | `true` | unset | Disables the hook |
| `CONTRACT_GUARD_LOG_DIR` | path | `.github/logs/copilot/api-contract-guard` | Directory for JSON Lines logs |

## What It Checks

- Prompt text mentions backend or frontend generation for TodoList flows.
- Prompt text does not mention contract, schema, DTOs, or the project skill and agent assets that enforce alignment.
- Prompt text requests UI or API changes that would likely impact DTOs without acknowledging the shared task contract.

## Example

### Warned prompt

```text
Build the task list page and connect it to the API.
```

### Better prompt

```text
Build the task list page, reuse the TodoList domain contract skill, and keep the frontend aligned with the FastAPI task DTOs and error envelope.
```

## Log Format

Events are written to `.github/logs/copilot/api-contract-guard/contract.log`:

```json
{"timestamp":"2026-05-18T09:30:00Z","event":"contract_guard_warning","mode":"warn","reason":"missing_contract_context"}
```

## Limitations

- This hook validates prompt context, not generated source code correctness.
- It relies on keyword matching, so false positives are possible.
- Bash is required to execute the script in the same style as the reference hook library.