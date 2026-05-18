# TodoList Frontend Integration Notes

- Affected user flow: task board load, filter by `is_completed`, create task, edit task, complete task, reopen task, and delete task.
- API contract touched: `GET /tasks`, `POST /tasks`, `PATCH /tasks/{task_id}`, `POST /tasks/{task_id}/complete`, `POST /tasks/{task_id}/reopen`, and `DELETE /tasks/{task_id}` using the canonical fields `id`, `title`, `description`, `is_completed`, `due_at`, `created_at`, and `updated_at`.
- State transition behavior: the `useTasks` hook owns loading, filter state, mutation state, and normalized error handling; presentational components receive typed DTOs and explicit action handlers.
- Test impact: Vitest and React Testing Library coverage was added for initial rendering, create submission payload shape, edit submission payload shape, and normalized validation failure display.
- Integration note: browser-based frontend access required backend CORS support, so the FastAPI app now allows configurable frontend origins via `TODO_CORS_ORIGINS` with local Vite defaults.