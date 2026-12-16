
import { useCallback, useEffect, useState } from "react";

import StudentDashboard from "./pages/student/StudentDashboard";
import AvailableCourses from "./pages/student/AvailableCourses";
import EnrolledCourses from "./pages/student/EnrolledCourses";
import CourseDetails from "./pages/student/CourseDetails";
import LearningPage from "./pages/student/LearningPage";
import StudentNavbar from "./components/StudentNavbar";
import EmptyState from "./components/common/EmptyState";
import StudentProfile from "./pages/student/StudentProfile";
import StudentQuizzes from "./pages/student/StudentQuizzes";
import "./App.css";

const KNOWN_ROUTES = new Set([
  "#dashboard",
  "#available",
  "#courses",
  "#details",
  "#learning",
  "#profile",
  "#quizzes",
]);

function getHashRoute() {
  return window.location.hash || "#dashboard";
}

function App() {
  const [page, setPage] = useState(getHashRoute);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    const handleNavigation = () => {
      setPage(getHashRoute());
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.addEventListener("hashchange", handleNavigation);
    return () => {
      window.removeEventListener("hashchange", handleNavigation);
    };
  }, []);

  useEffect(() => {
    if (!notification) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setNotification(null);
    }, 4000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [notification]);

  const notify = useCallback((text, tone = "success") => {
    if (!text) return;

    setNotification({
      id: Date.now(),
      text,
      tone,
    });
  }, []);

  const routeParts = page.split("/");
  const baseRoute = routeParts[0] || "#dashboard";
  const routeCourseId = routeParts[1]
    ? decodeURIComponent(routeParts[1])
    : null;
  const routeLessonId = routeParts[2]
    ? decodeURIComponent(routeParts[2])
    : null;

  const isKnownRoute = KNOWN_ROUTES.has(baseRoute);

  return (
    <div className="lh-app-shell">
      <StudentNavbar currentPage={baseRoute} />

      {notification && (
        <div
          className={`lh-toast lh-toast--${notification.tone}`}
          role="status"
          aria-live="polite"
        >
          <span className="lh-toast__icon" aria-hidden="true">
            {notification.tone === "info"
              ? "i"
              : notification.tone === "warning"
                ? "!"
                : "✓"}
          </span>

          <span className="lh-toast__text">
            {notification.text}
          </span>

          <button
            type="button"
            className="lh-toast__close"
            onClick={() => setNotification(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      <main className="lh-app-main">
        {baseRoute === "#dashboard" && (
          <StudentDashboard onNotify={notify} />
        )}

        {baseRoute === "#available" && (
          <AvailableCourses onNotify={notify} />
        )}

        {baseRoute === "#courses" && (
          <EnrolledCourses onNotify={notify} />
        )}

        {baseRoute === "#quizzes" && (
          <StudentQuizzes onNotify={notify} />
        )}

        {baseRoute === "#details" && (
          <CourseDetails
            courseId={routeCourseId}
            onNotify={notify}
          />
        )}

        {baseRoute === "#learning" && (
          <LearningPage
            courseId={routeCourseId}
            lessonId={routeLessonId}
            onNotify={notify}
          />
        )}

        {baseRoute === "#profile" && (
          <StudentProfile onNotify={notify} />
        )}

        {!isKnownRoute && (
          <div className="lh-page">
            <div className="lh-container">
              <EmptyState
                title="Page not found"
                description="The page you requested does not exist in the Student Learning Portal."
                actionLabel="Back to Dashboard"
                actionHref="#dashboard"
                secondaryActionLabel="Explore Courses"
                secondaryActionHref="#available"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
