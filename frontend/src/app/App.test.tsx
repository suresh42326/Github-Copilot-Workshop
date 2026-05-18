import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { within } from "@testing-library/react";

import { App } from "./App";

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
}

describe("App", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders tasks returned by the backend list contract", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          {
            id: 1,
            title: "Review seeded API contract",
            description: "Verify the shared task DTOs.",
            is_completed: false,
            due_at: "2026-05-20T09:00:00Z",
            created_at: "2026-05-18T09:00:00Z",
            updated_at: "2026-05-18T09:15:00Z",
          },
        ],
      }),
    );

    render(<App />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading tasks...");
    expect(await screen.findByText("Review seeded API contract")).toBeInTheDocument();
    expect(screen.getByText("Verify the shared task DTOs.")).toBeInTheDocument();
  });

  it("submits a create request with backend field names and renders the created task", async () => {
    const user = userEvent.setup();

    fetchMock
      .mockResolvedValueOnce(jsonResponse({ items: [] }))
      .mockResolvedValueOnce(
        jsonResponse({
          id: 7,
          title: "Plan demo",
          description: null,
          is_completed: false,
          due_at: null,
          created_at: "2026-05-18T10:00:00Z",
          updated_at: "2026-05-18T10:00:00Z",
        }, { status: 201 }),
      );

    render(<App />);

    await screen.findByText("No tasks match this view.");
    await user.type(screen.getByLabelText("Title"), "Plan demo");
    await user.click(screen.getByRole("button", { name: "Create task" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        "http://127.0.0.1:8000/tasks",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            title: "Plan demo",
            description: null,
            due_at: null,
          }),
        }),
      );
    });

    expect(await screen.findByText("Task created.")).toBeInTheDocument();
    expect(screen.getByText("Plan demo")).toBeInTheDocument();
  });

  it("submits an edit request and keeps the updated task visible", async () => {
    const user = userEvent.setup();

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: 4,
              title: "Draft release notes",
              description: null,
              is_completed: false,
              due_at: null,
              created_at: "2026-05-18T08:00:00Z",
              updated_at: "2026-05-18T08:00:00Z",
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          id: 4,
          title: "Publish release notes",
          description: "Share the final summary.",
          is_completed: false,
          due_at: null,
          created_at: "2026-05-18T08:00:00Z",
          updated_at: "2026-05-18T11:00:00Z",
        }),
      );

    render(<App />);

    expect(await screen.findByText("Draft release notes")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit" }));

    const titleField = screen.getByDisplayValue("Draft release notes");
    await user.clear(titleField);
    await user.type(titleField, "Publish release notes");
    const editForm = screen.getByRole("form", { name: "Edit task 4" });
    await user.type(within(editForm).getByLabelText("Description"), "Share the final summary.");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        "http://127.0.0.1:8000/tasks/4",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({
            title: "Publish release notes",
            description: "Share the final summary.",
            due_at: null,
          }),
        }),
      );
    });

    expect(await screen.findByText("Task updated.")).toBeInTheDocument();
    expect(screen.getByText("Publish release notes")).toBeInTheDocument();
    expect(screen.getByText("Share the final summary.")).toBeInTheDocument();
  });

  it("shows normalized backend validation failures near the relevant form action", async () => {
    const user = userEvent.setup();

    fetchMock
      .mockResolvedValueOnce(jsonResponse({ items: [] }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            error: {
              code: "validation_error",
              message: "The request payload is invalid.",
              details: [{ field: "body.title", message: "Title must be unique." }],
              requestId: "req-123",
            },
          },
          { status: 422 },
        ),
      );

    render(<App />);

    await screen.findByText("No tasks match this view.");
    await user.type(screen.getByLabelText("Title"), "Duplicate title");
    await user.click(screen.getByRole("button", { name: "Create task" }));

    expect(await screen.findByText("Title must be unique.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("The request payload is invalid.");
  });
});