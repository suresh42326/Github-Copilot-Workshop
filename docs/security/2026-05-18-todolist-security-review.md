# TodoList Security Review - 2026-05-18

## Scope

- Backend write and read paths in `backend/app`
- Frontend rendering and API boundary in `frontend/src`
- Secret and configuration hygiene for the TodoList app surface

## Checks Performed

- Reviewed SQLite query construction and write paths for injection risk
- Reviewed FastAPI request validation and error normalization for data leakage
- Reviewed React rendering paths for stored XSS and unsafe HTML injection
- Reviewed task API exposure for missing authentication or authorization controls
- Reviewed frontend API configuration for insecure transport defaults

## Findings

### 1. Unauthenticated full read/write access to every task endpoint

- Affected area: Backend task API
- Severity: 4 - High
- File and line references:
  - `backend/app/routers/tasks.py:23-24`
  - `backend/app/routers/tasks.py:28-38`
  - `backend/app/routers/tasks.py:42-62`
  - `backend/app/main.py:50`
- Exploit or failure scenario:
  Every task endpoint is mounted directly with no authentication dependency, no user context, and no ownership checks. If this service is deployed anywhere outside a fully trusted local environment, any caller who can reach the API can list all tasks, read individual tasks, create new tasks, overwrite existing tasks, mark them complete, reopen them, or delete them. This is a direct integrity and confidentiality failure rather than a theoretical hardening issue.
- Exact remediation guidance:
  Add an authentication layer before routing reaches `TaskService`, then bind task operations to a caller identity. At minimum:
  1. Require an authenticated principal on all `/tasks` routes.
  2. Add a stable owner field such as `user_id` to the task schema.
  3. Scope repository queries and mutations by both `task_id` and `user_id`.
  4. Add tests proving one caller cannot read or mutate another caller's tasks.
- Notes:
  This mitigation changes authentication and authorization assumptions, so it needs a product and deployment decision before implementation.

### 2. Frontend silently falls back to a plaintext HTTP API origin

- Affected area: Frontend API configuration
- Severity: 2 - Low
- File and line references:
  - `frontend/src/api/config.ts:1-9`
  - `frontend/.env.example:1`
- Exploit or failure scenario:
  When `VITE_API_BASE_URL` is missing, the client silently targets `http://127.0.0.1:8000`. In local development that is acceptable, but in a packaged or misconfigured deployment this creates a fail-open transport default: requests are sent to a plaintext origin instead of failing closed. In the best case the browser blocks the request as mixed content; in the worst case a non-TLS deployment normalizes cleartext traffic for task data and mutation requests.
- Exact remediation guidance:
  Remove the production fallback. Prefer one of these patterns:
  1. Use a same-origin relative API path such as `/api`.
  2. Fail startup with a clear error when `VITE_API_BASE_URL` is missing outside development.
  3. Keep the local HTTP value only in `.env.example`, not as a runtime code default.

## No Finding Areas

- SQLite access in `backend/app/repositories.py` uses parameterized queries throughout the reviewed CRUD paths; no SQL injection issue was identified in the current task API surface.
- React task rendering in `frontend/src/components/TaskItem.tsx` and related components renders task content as text and does not use `dangerouslySetInnerHTML`; no stored XSS issue was identified in the reviewed UI.
- Backend exception handlers in `backend/app/errors.py` normalize validation, not-found, and operational failures without returning raw SQLite exception text in reviewed paths.

## Residual Risks And Untested Areas

- No dependency vulnerability audit was performed for Python or npm packages.
- No reverse proxy, TLS, or deployment configuration was reviewed.
- Rate limiting and abuse controls were not present in the reviewed app surface and were not exercised dynamically.