---
description: 'Master execution prompt for generating the TodoList React and TypeScript frontend aligned to the backend contract from prompt 01.'
inspired-by: none
---

# Prompt 02: Frontend

You are building the frontend for **TodoList**, a full-stack application described as: **ToDoList to manage tasks**.

This phase depends on the backend and database work completed in `prompts/01_backend_and_database.md`. Before generating any code, load and follow the project asset chain in this order:

1. `.github/copilot-instructions.md`
2. `.github/skills/typesafe-api-fetching-react.md`
3. `.github/skills/todolist-domain-contracts.md`
4. `.github/agents/todolist-frontend-integration.agent.md`
5. `.github/agents/todolist-security-testing.agent.md`
6. `.github/hooks/api-contract-guard/README.md`

These project assets inherit their conventions from the surveyed `awesome-copilot/` reference library. Preserve that chain while generating implementation code.

## Objective

Generate the React + TypeScript frontend for TodoList, including:

- typed API client integration
- task list and task item rendering
- create and edit task flows
- completion and reopening interactions
- filter controls aligned with backend query parameters
- loading, success, empty, and error states
- frontend tests for rendering and API failure behavior

## Hard Contract Requirement

The frontend must align with the backend contract produced in prompt 01.

- Reuse the backend field names exactly.
- Reuse the backend error envelope shape exactly.
- Reuse supported filter parameters exactly.
- Do not invent frontend-only API fields to simplify component code.

If the backend contract is weak or missing, stop and repair that contract first instead of guessing around it.

## Required Frontend Scope

Implement a first-version TodoList UI that supports:

- viewing all tasks
- filtering by completion state
- creating a task
- editing a task
- completing and reopening a task
- deleting a task
- displaying validation and request failures clearly

## Non-Negotiable Rules

- Use React with TypeScript.
- Keep API access inside typed client modules or hooks, not inside presentational components.
- Use the guidance from `.github/skills/typesafe-api-fetching-react.md` for request typing, error normalization, and pending states.
- Use the shared task contract from `.github/skills/todolist-domain-contracts.md`.
- Keep backend URLs in one environment-aware client boundary.
- Preserve accessibility basics for forms, buttons, and status messaging.

## Required Deliverables

Produce or update the frontend implementation with:

- app shell or page entrypoint
- task list and task item components
- task creation and editing form components
- typed API client layer
- data-fetching or mutation hooks
- filter UI aligned with backend query parameters
- loading, empty, and error states
- frontend tests for rendering, submission, and failure handling

## Integration Expectations

- Treat `created_at`, `updated_at`, and `due_at` as transport strings and format them only for display.
- Parse the backend error envelope in one place.
- Keep optimistic updates reversible if you use them.
- Reflect backend validation failures near the relevant action or field.
- Keep state transitions explicit in the UI for complete, reopen, update, and delete.

## Security and Hook Expectations

- Apply the review posture from `.github/agents/todolist-security-testing.agent.md` while implementing.
- Respect `.github/hooks/api-contract-guard/README.md` when introducing or consuming DTO changes.
- Do not render user-authored task content as raw HTML.

## Output Requirements

When finished, summarize:

- frontend file structure created
- API client modules and hooks added
- components and user flows implemented
- tests added
- any contract mismatches found and how they were resolved

Do not redesign the backend in this phase unless a hard contract issue blocks the frontend. If such a blocker exists, fix the backend contract first and then continue with the frontend using the same field names and error envelope.