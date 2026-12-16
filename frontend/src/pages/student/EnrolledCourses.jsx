import { useEffect, useMemo, useState } from "react";
import CourseCard from "../../components/CourseCard";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import { useStudent } from "../../context/StudentContext";
import { getCourseKey, navigateToHash } from "../../utils/courseHelpers";
import "./EnrolledCourses.css";

function EnrolledCourses({ onNotify }) {
  const {
    coursesLoading,
    usingFallbackCourses,
    enrolledCourses,
    lessonsByCourse,
    loadLessonsForCourse,
    unenrollCourse,
    trackLastVisited,
    getCourseProgress,
  } = useStudent();

  const [activeTab, setActiveTab] = useState("all");
  const [courseToUnenroll, setCourseToUnenroll] = useState(null);

  useEffect(() => {
    if (usingFallbackCourses || enrolledCourses.length === 0) {
      return;
    }

    enrolledCourses.forEach((course) => {
      const id = getCourseKey(course);
      if (id && !Array.isArray(lessonsByCourse[id])) {
        loadLessonsForCourse(id);
      }
    });
  }, [enrolledCourses, lessonsByCourse, loadLessonsForCourse, usingFallbackCourses]);

  useEffect(() => {
    if (!courseToUnenroll) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setCourseToUnenroll(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [courseToUnenroll]);

  const enrichedEnrolled = useMemo(
    () =>
      enrolledCourses.map((course) => {
        const progress = getCourseProgress(course);
        const isCompleted =
          progress.totalLessons > 0 && progress.percentage === 100;
        return {
          course,
          progress,
          isCompleted,
        };
      }),
    [enrolledCourses, getCourseProgress]
  );

  const counts = useMemo(() => {
    const completed = enrichedEnrolled.filter((item) => item.isCompleted).length;
    return {
      all: enrichedEnrolled.length,
      inProgress: enrichedEnrolled.length - completed,
      completed,
    };
  }, [enrichedEnrolled]);

  const visibleCourses = useMemo(() => {
    if (activeTab === "completed") {
      return enrichedEnrolled.filter((item) => item.isCompleted);
    }
    if (activeTab === "in-progress") {
      return enrichedEnrolled.filter((item) => !item.isCompleted);
    }
    return enrichedEnrolled;
  }, [activeTab, enrichedEnrolled]);

  function handleContinue(course) {
    const id = getCourseKey(course);
    if (id) {
      trackLastVisited(id);
      navigateToHash(`#learning/${encodeURIComponent(id)}`);
      return;
    }
    navigateToHash("#learning");
  }

  function handleViewDetails(course) {
    const id = getCourseKey(course);
    if (id) {
      trackLastVisited(id);
      navigateToHash(`#details/${encodeURIComponent(id)}`);
      return;
    }
    navigateToHash("#details");
  }

  function confirmUnenroll() {
    if (!courseToUnenroll) {
      return;
    }
    const result = unenrollCourse(courseToUnenroll);
    setCourseToUnenroll(null);
    onNotify?.(result.message, "info");
  }

  return (
    <div className="lh-page lh-enrolled-page">
      <div className="lh-container lh-enrolled-stack">
        <header className="lh-page-header">
          <div>
            <span className="lh-page-header__eyebrow">My Learning</span>
            <h1 className="lh-page-header__title">My Enrolled Courses</h1>
            <p className="lh-page-header__subtitle">
              Track lesson completion and resume any of your active courses.
            </p>
          </div>
          <a href="#available" className="lh-btn lh-btn--primary">
            Explore More Courses
          </a>
        </header>

        {!coursesLoading && enrolledCourses.length > 0 && (
          <div className="lh-tabs" role="tablist" aria-label="Filter enrolled courses">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "all"}
              className={`lh-tab ${activeTab === "all" ? "is-active" : ""}`}
              onClick={() => setActiveTab("all")}
            >
              All <span className="lh-tab__count">{counts.all}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "in-progress"}
              className={`lh-tab ${activeTab === "in-progress" ? "is-active" : ""}`}
              onClick={() => setActiveTab("in-progress")}
            >
              In Progress <span className="lh-tab__count">{counts.inProgress}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "completed"}
              className={`lh-tab ${activeTab === "completed" ? "is-active" : ""}`}
              onClick={() => setActiveTab("completed")}
            >
              Completed <span className="lh-tab__count">{counts.completed}</span>
            </button>
          </div>
        )}

        {coursesLoading ? (
          <LoadingState count={3} message="Loading your enrolled courses..." />
        ) : enrolledCourses.length === 0 ? (
          <EmptyState
            title="No courses enrolled yet"
            description="Visit Explore Courses to discover subjects and enroll in your first course."
            actionLabel="Explore Courses"
            actionHref="#available"
            secondaryActionLabel="Back to Dashboard"
            secondaryActionHref="#dashboard"
          />
        ) : visibleCourses.length > 0 ? (
          <div className="lh-course-grid">
            {visibleCourses.map(({ course, progress }) => (
              <CourseCard
                key={getCourseKey(course)}
                course={course}
                variant="enrolled"
                enrolled
                progress={progress}
                onContinue={handleContinue}
                onViewDetails={handleViewDetails}
                onUnenroll={setCourseToUnenroll}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            compact
            title={
              activeTab === "completed"
                ? "No completed courses yet"
                : "No courses in progress"
            }
            description={
              activeTab === "completed"
                ? "Complete all lessons in a course to see it listed here."
                : "All of your enrolled courses have been completed!"
            }
            actionLabel="Show All Enrolled Courses"
            onAction={() => setActiveTab("all")}
          />
        )}
      </div>

      {/* Unenroll Confirmation Dialog */}
      {courseToUnenroll && (
        <div
          className="lh-modal-backdrop"
          onClick={() => setCourseToUnenroll(null)}
        >
          <div
            className="lh-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="unenroll-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="unenroll-dialog-title" className="lh-modal__title">
              Unenroll from {courseToUnenroll.title}?
            </h2>
            <p className="lh-modal__desc">
              This will remove <strong>{courseToUnenroll.title}</strong> from your
              enrolled courses list. You can re-enroll anytime from Explore Courses.
            </p>
            <div className="lh-modal__actions">
              <button
                type="button"
                className="lh-btn lh-btn--secondary"
                onClick={() => setCourseToUnenroll(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="lh-btn lh-btn--danger"
                onClick={confirmUnenroll}
              >
                Yes, Unenroll
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EnrolledCourses;
