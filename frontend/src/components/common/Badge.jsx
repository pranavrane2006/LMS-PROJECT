import "./Badge.css";

function Badge({
  children,
  variant = "neutral",
  size = "sm",
  className = "",
}) {
  return (
    <span className={`lh-badge lh-badge--${variant} lh-badge--${size} ${className}`.trim()}>
      {children}
    </span>
  );
}

export default Badge;
