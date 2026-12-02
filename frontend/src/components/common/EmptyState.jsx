import "./EmptyState.css";

function DefaultEmptyIcon() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
      <path d="M9 10h6" />
      <path d="M9 14h4" />
    </svg>
  );
}

function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryActionLabel,
  secondaryActionHref,
  onSecondaryAction,
  compact = false,
}) {
  return (
    <div className={`lh-empty ${compact ? "lh-empty--compact" : ""}`}>
      <div className="lh-empty__icon" aria-hidden="true">
        {icon || <DefaultEmptyIcon />}
      </div>

      <h3 className="lh-empty__title">{title}</h3>
      {description && <p className="lh-empty__desc">{description}</p>}

      {(actionLabel || secondaryActionLabel) && (
        <div className="lh-empty__actions">
          {actionLabel &&
            (actionHref ? (
              <a href={actionHref} className="lh-btn lh-btn--primary">
                {actionLabel}
              </a>
            ) : (
              <button
                type="button"
                className="lh-btn lh-btn--primary"
                onClick={onAction}
              >
                {actionLabel}
              </button>
            ))}

          {secondaryActionLabel &&
            (secondaryActionHref ? (
              <a href={secondaryActionHref} className="lh-btn lh-btn--secondary">
                {secondaryActionLabel}
              </a>
            ) : (
              <button
                type="button"
                className="lh-btn lh-btn--secondary"
                onClick={onSecondaryAction}
              >
                {secondaryActionLabel}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export default EmptyState;
