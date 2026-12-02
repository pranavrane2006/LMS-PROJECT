import "./ProgressBar.css";

function ProgressBar({
  percentage = 0,
  label,
  sublabel,
  showPercentage = true,
  size = "md",
  tone,
}) {
  const safeValue = Number.isFinite(Number(percentage))
    ? Math.max(0, Math.min(100, Math.round(Number(percentage))))
    : 0;

  const resolvedTone = tone || (safeValue === 100 ? "success" : "accent");

  return (
    <div className={`lh-progress lh-progress--${size}`}>
      {(label || showPercentage) && (
        <div className="lh-progress__header">
          {label && <span className="lh-progress__label">{label}</span>}
          {showPercentage && (
            <span className={`lh-progress__value lh-progress__value--${resolvedTone}`}>
              {safeValue}%
            </span>
          )}
        </div>
      )}

      <div
        className="lh-progress__track"
        role="progressbar"
        aria-valuenow={safeValue}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || "Course completion progress"}
      >
        <div
          className={`lh-progress__fill lh-progress__fill--${resolvedTone}`}
          style={{ width: `${safeValue}%` }}
        />
      </div>

      {sublabel && <p className="lh-progress__sublabel">{sublabel}</p>}
    </div>
  );
}

export default ProgressBar;
