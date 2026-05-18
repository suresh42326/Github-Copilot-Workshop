---
description: 'Project-wide development guardrails for the TodoList FastAPI, React, TypeScript, and SQLite stack.'
applyTo: '**'
inspired-by:
  - 'awesome-copilot/instructions/security-and-owasp.instructions.md'
  - 'awesome-copilot/instructions/python-mcp-server.instructions.md'
---

# TodoList Development Standards

TodoList is a full-stack task management application with a React + TypeScript frontend, a FastAPI backend, and a SQLite data store. Use these instructions for architecture boundaries, quality defaults, and security guardrails. Keep feature-specific implementation recipes in project skills, not in this file.

## Project Context

- Frontend: React with TypeScript in strict mode.
- Backend: FastAPI with explicit request and response models.
- Database: SQLite with parameterized access and migration-safe schema changes.
- Domain: Task management for creating, updating, filtering, and completing todo items.

## Architecture Guardrails

- Keep the frontend, backend, and persistence layers separated. UI components must not know SQLite details, and database code must not produce UI-specific shapes.
- Treat the backend API as the only contract boundary between React and SQLite.
- Define TodoList entities once and keep field naming stable across request models, response models, and client types.
- Prefer simple modules and vertical slices over generic abstractions. Add indirection only when at least two real call sites need it.
- Keep state transitions explicit. Completing, reopening, editing, or deleting a task must be represented as named operations, not ad hoc field mutation spread across files.

## Frontend Standards

- Use TypeScript types for every component prop, API response, and form model.
- Keep presentation components focused on rendering and interaction. Put network access, caching, and request normalization in dedicated client utilities or hooks.
- Do not hard-code backend URLs inside components. Read environment-aware API configuration from a single client boundary.
- Prefer controlled forms or clearly documented form libraries. Validation rules for required fields, due dates, and status values must be visible in code.
- Preserve accessibility basics: semantic buttons, labeled inputs, keyboard-reachable task actions, and status feedback for loading and failure states.

## Backend Standards

- Model every endpoint with explicit FastAPI request and response schemas.
- Keep route handlers thin. Business rules, database access, and error normalization belong in separate service or repository modules.
- Return consistent JSON error envelopes with machine-readable codes and human-readable messages.
- Use dependency injection for shared resources such as database connections, settings, and request-scoped context.
- Keep seed logic, schema initialization, and runtime request handling separate so development setup code does not leak into production behavior.

## SQLite Standards

- Use parameterized queries or ORM-generated statements only. Never build SQL from string interpolation or concatenated user input.
- Enable foreign keys and keep schema changes additive and migration-friendly.
- Create indexes only for proven access patterns such as filtering by completion state, due date, or creation timestamp.
- Treat SQLite constraint failures, lock timeouts, and missing records as first-class error cases with explicit handling.
- Avoid hiding schema changes inside request handlers. Schema creation and seeding belong to startup or dedicated initialization workflows.

## API Contract Discipline

- Keep backend and frontend field names aligned. Do not rename fields on one side without updating the other side in the same change.
- Normalize dates and timestamps consistently. Prefer ISO 8601 strings at the API boundary.
- Document nullable and optional fields explicitly. Missing, null, and empty string values must not be used interchangeably.
- When pagination or filtering is introduced, keep query parameter names stable and return predictable metadata.

## Testing Expectations

- Add backend tests for task creation, listing, updates, completion changes, validation failures, and database error handling.
- Add frontend tests for task rendering, form submission, optimistic or pending states, and API failure handling.
- Test against realistic TodoList scenarios instead of synthetic placeholders.
- Keep tests deterministic. Seed known data and avoid time-sensitive assertions unless the clock is controlled.

## Security Guardrails

**CRITICAL**

- Never commit secrets, tokens, or local database files that contain sensitive data.
- Never construct SQL using f-strings, `%` formatting, or string concatenation.
- Validate and constrain all user input before it reaches database or template boundaries.
- Do not trust frontend validation alone. Backend validation is mandatory for every write path.

**IMPORTANT**

- Do not leak stack traces, raw SQLite error strings, or internal file paths in API responses.
- Sanitize any user-authored text before rendering it as HTML. Prefer plain text rendering unless rich text is a real requirement.
- Use least-privilege defaults for local scripts and generated files.

**SUGGESTION**

- Include correlation identifiers or request context in server logs for failed writes and unexpected exceptions.
- Keep dependency versions current enough to avoid known security issues in FastAPI, React, and supporting libraries.

## Change Boundaries

- Use this file for high-level conventions only.
- Put task-specific implementation playbooks in `.github/skills/`.
- Put role-based workflows in `.github/agents/`.
- Put automatic prompt and tool guard behavior in `.github/hooks/`.

When multiple assets apply, prefer this file for project defaults and use the more specific skill, agent, or hook for task execution details.