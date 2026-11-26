import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, getErrorMessage } from '../api/client';
import { DESCRIPTION_MAX, TITLE_MAX } from '../types/task';
import type { NewTask } from '../types/task';

interface Props {
  onSubmit: (input: NewTask) => Promise<void>;
}

type FieldErrors = { title?: string; description?: string };

export function TaskForm({ onSubmit }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    // Client-side checks: nothing is sent if these fail.
    const errors: FieldErrors = {};
    if (!cleanTitle) errors.title = 'Title is required';
    else if (cleanTitle.length > TITLE_MAX) errors.title = `Title must be at most ${TITLE_MAX} characters`;
    if (cleanDescription.length > DESCRIPTION_MAX) {
      errors.description = `Description must be at most ${DESCRIPTION_MAX} characters`;
    }

    setFormError(null);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({ title: cleanTitle, description: cleanDescription });
      setTitle('');
      setDescription('');
    } catch (err) {
      // Show server errors next to the right field using error.details.
      if (err instanceof ApiError && err.details?.length) {
        const serverErrors: FieldErrors = {};
        let unmatched = false;
        for (const d of err.details) {
          if (d.field === 'title' || d.field === 'description') serverErrors[d.field] = d.message;
          else unmatched = true;
        }
        setFieldErrors(serverErrors);
        if (unmatched) setFormError(err.message);
      } else {
        setFormError(getErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>Add a task</h2>

      <div className="field">
        <label htmlFor="task-title">Title</label>
        <input
          id="task-title"
          type="text"
          value={title}
          maxLength={TITLE_MAX}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={fieldErrors.title ? 'task-title-error' : undefined}
          disabled={submitting}
          autoComplete="off"
        />
        <div className="field-foot">
          {fieldErrors.title ? (
            <p id="task-title-error" className="field-error" role="alert">
              {fieldErrors.title}
            </p>
          ) : (
            <span />
          )}
          <span className="counter">
            {title.length}/{TITLE_MAX}
          </span>
        </div>
      </div>

      <div className="field">
        <label htmlFor="task-description">
          Description <span className="optional">(optional)</span>
        </label>
        <textarea
          id="task-description"
          rows={3}
          value={description}
          maxLength={DESCRIPTION_MAX}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={fieldErrors.description ? 'task-description-error' : undefined}
          disabled={submitting}
        />
        <div className="field-foot">
          {fieldErrors.description ? (
            <p id="task-description-error" className="field-error" role="alert">
              {fieldErrors.description}
            </p>
          ) : (
            <span />
          )}
          <span className="counter">
            {description.length}/{DESCRIPTION_MAX}
          </span>
        </div>
      </div>

      {formError && (
        <p className="field-error" role="alert">
          {formError}
        </p>
      )}

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Adding…' : 'Add task'}
      </button>
    </form>
  );
}