
import { useCallback, useEffect, useState } from "react";
import "../../App.css";
import "./instructor.css";
import InstructorNavbar from "../../components/instructor/InstructorNavbar";
import EmptyState from "../../components/common/EmptyState";
import Dashboard from "./Dashboard";
import Courses from "./Courses";
import CourseForm from "./CourseForm";
import CourseDetail from "./CourseDetail";
import LessonForm from "./LessonForm";
import Quizzes from "./Quizzes";

function renderPage(route, notify) {
  const [, section, courseId, sub, lessonId, action, extra] = route.split("/");
  const props = { notify, courseId, key: route };

  if (extra) return null;
  if (!section) return <Dashboard {...props} />;

  if (section === "quizzes") {
    return <Quizzes {...props} />;
  }

  if (section !== "courses") return null;
  if (!courseId) return <Courses {...props} />;
  if (courseId === "new") return sub ? null : <CourseForm {...props} courseId={undefined} />;
  if (!sub) return <CourseDetail {...props} />;
  if (sub === "edit" && !lessonId) return <CourseForm {...props} />;
  if (sub === "lessons" && lessonId === "new" && !action) return <LessonForm {...props} />;
  if (sub === "lessons" && lessonId && action === "edit") {
    return <LessonForm {...props} lessonId={lessonId} />;
  }

  return null;
}

function InstructorApp() {
  const [route, setRoute] = useState(window.location.hash);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const update = () => {
      setRoute(window.location.hash);
      window.scrollTo(0, 0);
    };

    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  useEffect(() => {
    document.title = "LearnHub | Instructor Portal";
    return () => {
      document.title = "LearnHub | Student Learning Portal";
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((text, tone = "success") => {
    setToast({ text, tone });
  }, []);

  const cleanRoute = route.replace(/\/+$/, "");

  return (
    <div className="lh-app-shell">
      <InstructorNavbar route={cleanRoute} />

      {toast && (
        <div className={`lh-toast lh-toast--${toast.tone}`} role="status">
          <span className="lh-toast__text">{toast.text}</span>
          <button
            type="button"
            className="lh-toast__close"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      <main className="lh-app-main lh-page">
        <div className="lh-container">
          {renderPage(cleanRoute, notify) || (
            <EmptyState
              title="Page not found"
              description="This page does not exist in the Instructor Portal."
              actionLabel="Back to Dashboard"
              actionHref="#instructor"
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default InstructorApp;
