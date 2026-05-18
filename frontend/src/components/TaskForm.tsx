import { useEffect, useId, useState, type FormEvent } from "react";

import type { FieldErrors } from "../api/errors";
import type { TaskWritePayload } from "../api/contracts";
import type { MutationResult } from "../types/mutations";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "../utils/datetime";

interface TaskFormProps {
  ariaLabel: string;
  submitLabel: string;
  busy: boolean;
  initialValues?: TaskWritePayload;
  resetOnSuccess?: boolean;
  onSubmit: (payload: TaskWritePayload) => Promise<MutationResult<unknown>>;
  onCancel?: () => void;
}

export function TaskForm({
  ariaLabel,
  submitLabel,
  busy,
  initialValues,
  resetOnSuccess = false,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [dueAt, setDueAt] = useState(toDateTimeLocalValue(initialValues?.due_at ?? null));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const formId = useId();

  useEffect(() => {
    setTitle(initialValues?.title ?? "");
    setDescription(initialValues?.description ?? "");
    setDueAt(toDateTimeLocalValue(initialValues?.due_at ?? null));
    setFieldErrors({});
    setFormError(null);
  }, [initialValues]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFieldErrors({ title: "Title is required." });
      setFormError("Add a title before saving this task.");
      return;
    }

    setFieldErrors({});
    setFormError(null);

    const result = await onSubmit({
      title: trimmedTitle,
      description: description.trim() ? description.trim() : null,
      due_at: fromDateTimeLocalValue(dueAt),
    });

    if (!result.ok) {
      setFieldErrors(result.error.fieldErrors);
      setFormError(result.error.message);
      return;
    }

    if (resetOnSuccess) {
      setTitle("");
      setDescription("");
      setDueAt("");
    }
  }

  return (
    <form className="task-form" aria-label={ariaLabel} onSubmit={handleSubmit}>
      <div className="field-group">
        <label className="field-label" htmlFor={`${formId}-title`}>
          Title
        </label>
        <input
          id={`${formId}-title`}
          name="title"
          className="field-input"
          type="text"
          maxLength={200}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setFieldErrors((currentErrors) => ({ ...currentErrors, title: undefined }));
          }}
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={fieldErrors.title ? `${formId}-title-error` : undefined}
          disabled={busy}
        />
        {fieldErrors.title ? (
          <p className="field-error" id={`${formId}-title-error`}>
            {fieldErrors.title}
          </p>
        ) : null}
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor={`${formId}-description`}>
          Description
        </label>
        <textarea
          id={`${formId}-description`}
          name="description"
          className="field-input field-textarea"
          rows={4}
          maxLength={4000}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            setFieldErrors((currentErrors) => ({ ...currentErrors, description: undefined }));
          }}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={fieldErrors.description ? `${formId}-description-error` : undefined}
          disabled={busy}
        />
        {fieldErrors.description ? (
          <p className="field-error" id={`${formId}-description-error`}>
            {fieldErrors.description}
          </p>
        ) : null}
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor={`${formId}-due-at`}>
          Due at
        </label>
        <input
          id={`${formId}-due-at`}
          name="due_at"
          className="field-input"
          type="datetime-local"
          value={dueAt}
          onChange={(event) => {
            setDueAt(event.target.value);
            setFieldErrors((currentErrors) => ({ ...currentErrors, due_at: undefined }));
          }}
          aria-invalid={Boolean(fieldErrors.due_at)}
          aria-describedby={fieldErrors.due_at ? `${formId}-due-at-error` : undefined}
          disabled={busy}
        />
        {fieldErrors.due_at ? (
          <p className="field-error" id={`${formId}-due-at-error`}>
            {fieldErrors.due_at}
          </p>
        ) : null}
      </div>

      {formError ? (
        <div className="form-error" role="alert">
          {formError}
        </div>
      ) : null}

      <div className="task-form-actions">
        <button className="button button-primary" type="submit" disabled={busy}>
          {busy ? "Saving..." : submitLabel}
        </button>
        {onCancel ? (
          <button className="button button-secondary" type="button" disabled={busy} onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}