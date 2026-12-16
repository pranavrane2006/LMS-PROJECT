
import "../StudentNavbar.css";
import { logout } from "../../services/authService";

const ITEMS = [
  { href: "#instructor", label: "Dashboard" },
  { href: "#instructor/courses", label: "My Courses" },
  { href: "#instructor/courses/new", label: "Create Course" },
  { href: "#instructor/quizzes", label: "Quizzes" },
];

function InstructorNavbar({ route }) {
  const active = ITEMS.find((item) => {
    if (item.href === "#instructor") return route === item.href;
    if (item.href === "#instructor/courses") {
      return route.startsWith("#instructor/courses") &&
        route !== "#instructor/courses/new";
    }
    return route === item.href || route.startsWith(`${item.href}/`);
  })?.href;

  return (
    <header className="lh-navbar-wrap">
      <nav className="lh-navbar lh-container in-navbar" aria-label="Instructor portal navigation">
        <a href="#instructor" className="lh-brand">
          <span className="lh-brand-mark" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="8" fill="#6257d9" />
              <path d="M14 7L22 11.2L14 15.4L6 11.2L14 7Z" fill="#ffffff" />
              <path d="M8.5 14V18.5C8.5 19.9 10.96 21 14 21C17.04 21 19.5 19.9 19.5 18.5V14L14 16.9L8.5 14Z" fill="#dcd8ff" />
            </svg>
          </span>
          <span className="lh-brand__text">
            <span className="lh-brand__name">LearnHub</span>
            <span className="lh-brand__tag">Instructor</span>
          </span>
        </a>

        <div className="in-nav-links">
          {ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`lh-nav-link ${active === item.href ? "is-active" : ""}`}
              aria-current={active === item.href ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}

          <button
            type="button"
            className="lh-nav-link"
            onClick={logout}
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              font: "inherit",
              color: "#dc2626",
            }}
          >
            Logout
          </button>
        </div>
      </nav>
    </header>
  );
}

export default InstructorNavbar;
