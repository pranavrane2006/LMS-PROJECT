import { useEffect, useRef } from "react";
import EmptyState from "../common/EmptyState";
import LoadingState from "../common/LoadingState";

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="lh-page-header in-header">
      <div>
        <span className="lh-page-header__eyebrow">Instructor Portal</span>
        <h1 className="lh-page-header__title">{title}</h1>
        {subtitle && <p className="lh-page-header__subtitle">{subtitle}</p>}
      </div>
      {children && <div className="in-actions">{children}</div>}
    </div>
  );
}

/** Loading and error handling around data from useLoad. */
export function Loaded({ state, children }) {
  if (state.loading) return <LoadingState variant="spinner" message="Loading..." />;
  if (state.error) {
    return (
      <EmptyState
        title="Something went wrong"
        description={state.error}
        actionLabel="Try again"
        onAction={state.reload}
        secondaryActionLabel="Back to Dashboard"
        secondaryActionHref="#instructor"
      />
    );
  }
  return children(state.data);
}

export function Field({ label, name, error, hint, as: Control = "input", ...props }) {
  return (
    <div className="in-field">
      <label htmlFor={name}>{label}</label>
      <Control
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        {...props}
      />
      {hint && !error && <small>{hint}</small>}
      {error && (
        <small id={`${name}-error`} className="in-error">
          {error}
        </small>
      )}
    </div>
  );
}

export function ConfirmDialog({ title, message, busy, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="in-dialog"
      aria-labelledby="in-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id="in-dialog-title">{title}</h2>
      <p>{message}</p>
      <div className="in-actions">
        <button type="button" className="lh-btn lh-btn--secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="lh-btn lh-btn--danger" onClick={onConfirm} disabled={busy}>
          {busy ? "Deleting..." : "Delete"}
        </button>
      </div>
    </dialog>
  );
}
