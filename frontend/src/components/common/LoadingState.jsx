import "./LoadingState.css";

function LoadingState({
  variant = "cards",
  count = 3,
  message = "Loading courses...",
}) {
  if (variant === "spinner") {
    return (
      <div className="lh-loading-inline" role="status" aria-live="polite">
        <span className="lh-spinner" aria-hidden="true" />
        <span className="lh-loading-inline__text">{message}</span>
      </div>
    );
  }

  return (
    <div className="lh-skeleton-grid" role="status" aria-live="polite">
      <span className="sr-only">{message}</span>
      {Array.from({ length: count }).map((_, index) => (
        <div className="lh-skeleton-card" key={index} aria-hidden="true">
          <div className="lh-skeleton-card__media lh-shimmer" />
          <div className="lh-skeleton-card__body">
            <div className="lh-skeleton-line lh-skeleton-line--short lh-shimmer" />
            <div className="lh-skeleton-line lh-skeleton-line--title lh-shimmer" />
            <div className="lh-skeleton-line lh-shimmer" />
            <div className="lh-skeleton-line lh-skeleton-line--medium lh-shimmer" />
            <div className="lh-skeleton-card__footer">
              <div className="lh-skeleton-btn lh-shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default LoadingState;
