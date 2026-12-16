
import { useEffect, useRef, useState } from "react";
import { useStudent } from "../context/StudentContext";
import { logout } from "../services/authService";
import "./StudentNavbar.css";

const NAV_ITEMS = [
  { href: "#dashboard", label: "Dashboard" },
  { href: "#courses", label: "My Courses", showCount: true },
  { href: "#available", label: "Explore Courses" },
  { href: "#quizzes", label: "My Quizzes" },
  { href: "#profile", label: "My Profile" },
];

function getInitials(name) {
  const parts = String(name || "Student")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function LearnHubLogo() {
  return (
    <span className="lh-brand-mark" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
        <rect width="28" height="28" rx="8" fill="#6257d9" />
        <path d="M14 7L22 11.2L14 15.4L6 11.2L14 7Z" fill="#ffffff" />
        <path
          d="M8.5 14V18.5C8.5 19.9 10.96 21 14 21C17.04 21 19.5 19.9 19.5 18.5V14L14 16.9L8.5 14Z"
          fill="#dcd8ff"
        />
      </svg>
    </span>
  );
}

function StudentNavbar({ currentPage = "#dashboard" }) {
  const { studentProfile, enrolledCourseIds } = useStudent();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const normalizedRoute = currentPage.split("/")[0] || "#dashboard";

  useEffect(() => {
    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        setMobileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleNavClick() {
    setMobileOpen(false);
    setProfileMenuOpen(false);
  }

  async function handleLogout() {
    setProfileMenuOpen(false);
    setMobileOpen(false);
    await logout();
  }

  return (
    <header className="lh-navbar-wrap">
      <nav className="lh-navbar lh-container" aria-label="Student portal navigation">
        <a
          href="#dashboard"
          className="lh-brand"
          onClick={handleNavClick}
          aria-label="LearnHub Student Portal Home"
        >
          <LearnHubLogo />
          <span className="lh-brand__text">
            <span className="lh-brand__name">LearnHub</span>
            <span className="lh-brand__tag">Student</span>
          </span>
        </a>

        <div className="lh-nav-links">
          {NAV_ITEMS.map((item) => {
            const isActive = normalizedRoute === item.href;

            return (
              <a
                key={item.href}
                href={item.href}
                className={`lh-nav-link ${isActive ? "is-active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={handleNavClick}
              >
                <span>{item.label}</span>
                {item.showCount && enrolledCourseIds.length > 0 && (
                  <span className="lh-nav-count">{enrolledCourseIds.length}</span>
                )}
              </a>
            );
          })}
        </div>

        <div className="lh-navbar__right">
          <div className="lh-profile-menu" ref={menuRef}>
            <button
              type="button"
              className="lh-profile-trigger"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              aria-label="Open student account menu"
            >
              <span className="lh-profile-trigger__avatar" aria-hidden="true">
                {getInitials(studentProfile.name)}
              </span>

              <span className="lh-profile-trigger__info">
                <span className="lh-profile-trigger__name">
                  {studentProfile.name}
                </span>
                <span className="lh-profile-trigger__role">
                  {studentProfile.studentId}
                </span>
              </span>

              <svg
                className={`lh-profile-trigger__chevron ${
                  profileMenuOpen ? "is-open" : ""
                }`}
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {profileMenuOpen && (
              <div className="lh-profile-dropdown" role="menu">
                <div className="lh-profile-dropdown__header">
                  <p className="lh-profile-dropdown__name">
                    {studentProfile.name}
                  </p>
                  <p className="lh-profile-dropdown__email">
                    {studentProfile.email}
                  </p>
                </div>

                <div className="lh-profile-dropdown__divider" />

                <a
                  href="#profile"
                  role="menuitem"
                  className="lh-profile-dropdown__item"
                  onClick={handleNavClick}
                >
                  My Profile
                </a>

                <a
                  href="#courses"
                  role="menuitem"
                  className="lh-profile-dropdown__item"
                  onClick={handleNavClick}
                >
                  My Enrolled Courses ({enrolledCourseIds.length})
                </a>

                <a
                  href="#available"
                  role="menuitem"
                  className="lh-profile-dropdown__item"
                  onClick={handleNavClick}
                >
                  Explore Catalog
                </a>

                <div className="lh-profile-dropdown__divider" />

                <button
                  type="button"
                  role="menuitem"
                  className="lh-profile-dropdown__item"
                  onClick={handleLogout}
                  style={{
                    width: "100%",
                    border: "none",
                    background: "transparent",
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#dc2626",
                    font: "inherit",
                  }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="lh-mobile-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            {mobileOpen ? (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="lh-mobile-drawer">
          <div className="lh-container lh-mobile-drawer__inner">
            {NAV_ITEMS.map((item) => {
              const isActive = normalizedRoute === item.href;

              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`lh-mobile-link ${isActive ? "is-active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={handleNavClick}
                >
                  <span>{item.label}</span>
                  {item.showCount && enrolledCourseIds.length > 0 && (
                    <span className="lh-nav-count">{enrolledCourseIds.length}</span>
                  )}
                </a>
              );
            })}
            <button
              type="button"
              className="lh-mobile-link"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default StudentNavbar;
