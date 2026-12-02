import { useEffect, useMemo } from "react";
import CourseCard from "../../components/CourseCard";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import ProgressBar from "../../components/ProgressBar";
import { useStudent } from "../../context/StudentContext";
import { getCourseKey, navigateToHash } from "../../utils/courseHelpers";
import "./StudentDashboard.css";

function StudentDashboard({ onNotify }) {
  const {
    courses,
    coursesLoading,
    usingFallbackCourses,
    enrolledCourses,
    learningStats,
    lessonsByCourse,
    studentProfile,
    lastVisited,
    isEnrolled,
    enrollCourse,
    loadLessonsForCourse,
    trackLastVisited,
    getCourseProgress,
  } = useStudent();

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

  const {
    continueTargetCourse,
    suggestedFromCompleted,
    allEnrolledCompleted,
  } = useMemo(() => {
    if (enrolledCourses.length === 0) {
      return {
        continueTargetCourse: null,
        suggestedFromCompleted: false,
        allEnrolledCompleted: false,
      };
    }

    const isCompleted = (course) => {
      const p = getCourseProgress(course);
      return p.totalLessons > 0 && p.percentage === 100;
    };

    const lastVisitedCourse = lastVisited?.courseId
      ? enrolledCourses.find(
          (course) => getCourseKey(course) === lastVisited.courseId
        )
      : null;

    if (lastVisitedCourse && !isCompleted(lastVisitedCourse)) {
      return {
        continueTargetCourse: lastVisitedCourse,
        suggestedFromCompleted: false,
        allEnrolledCompleted: false,
      };
    }

    const nextIncomplete = enrolledCourses.find((course) => !isCompleted(course));
    if (nextIncomplete) {
      return {
        continueTargetCourse: nextIncomplete,
        suggestedFromCompleted: Boolean(lastVisitedCourse && isCompleted(lastVisitedCourse)),
        allEnrolledCompleted: false,
      };
    }

    return {
      continueTargetCourse: null,
      suggestedFromCompleted: false,
      allEnrolledCompleted: true,
    };
  }, [enrolledCourses, lastVisited, getCourseProgress]);

  const continueProgress = continueTargetCourse
    ? getCourseProgress(continueTargetCourse)
    : null;

  const recommendedCourses = useMemo(
    () => courses.filter((course) => !isEnrolled(course)).slice(0, 3),
    [courses, isEnrolled]
  );

  function handleContinueCourse(course) {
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

  function handleEnroll(course) {
    const result = enrollCourse(course);
    onNotify?.(result.message, result.enrolled ? "success" : "info");
  }

  const firstName =
    String(studentProfile?.name || "Student").trim().split(/\s+/)[0] ||
    "Student";

  return (
    <div className="lh-page lh-dashboard-page">
      <div className="lh-container lh-dashboard-stack">
        {/* A. Welcome Hero */}
        <section className="lh-hero" aria-label="Student welcome overview">
          <div className="lh-hero__content">
            <span className="lh-hero__eyebrow">Student Learning Portal</span>
            <h1 className="lh-hero__title">Welcome back, {firstName}!</h1>
            <p className="lh-hero__subtitle">
              {allEnrolledCompleted
                ? "Great work! You have completed all lessons across your enrolled courses. Explore the catalog to keep learning."
                : enrolledCourses.length > 0
                  ? "Stay consistent with your goals. Pick up right where you left off or explore new skills."
                  : "Build job-ready skills with structured courses. Enroll in your first course to start tracking progress."}
            </p>

            <div className="lh-hero__actions">
              {continueTargetCourse ? (
                <button
                  type="button"
                  className="lh-btn lh-btn--primary lh-btn--lg"
                  onClick={() => handleContinueCourse(continueTargetCourse)}
                >
                  Continue Learning
                </button>
              ) : (
                <a href="#available" className="lh-btn lh-btn--primary lh-btn--lg">
                  Explore Courses
                </a>
              )}

              <a href="#courses" className="lh-btn lh-btn--hero-secondary lh-btn--lg">
                My Courses ({enrolledCourses.length})
              </a>
            </div>
          </div>

          <div className="lh-hero__panel">
            {continueTargetCourse ? (
              <div className="lh-resume-box">
                <span className="lh-resume-box__label">
                  {suggestedFromCompleted ? "Suggested Next" : "Up Next"}
                </span>
                <h2 className="lh-resume-box__title">
                  {continueTargetCourse.title}
                </h2>
                <p className="lh-resume-box__meta">
                  {continueProgress.totalLessons > 0
                    ? `${continueProgress.completedCount} of ${continueProgress.totalLessons} lessons completed`
                    : "Ready to resume your lessons"}
                </p>
                <ProgressBar
                  percentage={continueProgress.percentage}
                  showPercentage
                  size="md"
                />
                <button
                  type="button"
                  className="lh-btn lh-btn--soft lh-btn--full"
                  onClick={() => handleContinueCourse(continueTargetCourse)}
                >
                  Resume Lesson
                </button>
              </div>
            ) : allEnrolledCompleted ? (
              <div className="lh-resume-box">
                <span className="lh-resume-box__label lh-resume-box__label--success">
                  All Caught Up
                </span>
                <h2 className="lh-resume-box__title">
                  All Courses Completed!
                </h2>
                <p className="lh-resume-box__meta">
                  You have finished all {learningStats.enrolledCount} enrolled{" "}
                  {learningStats.enrolledCount === 1 ? "course" : "courses"}.
                </p>
                <a
                  href="#available"
                  className="lh-btn lh-btn--primary lh-btn--full"
                >
                  Explore Courses
                </a>
              </div>
            ) : (
              <div className="lh-resume-box">
                <span className="lh-resume-box__label">Get Started</span>
                <h2 className="lh-resume-box__title">
                  {courses.length} Courses Ready
                </h2>
                <p className="lh-resume-box__meta">
                  Browse the catalog and enroll in courses tailored to your track.
                </p>
                <a
                  href="#available"
                  className="lh-btn lh-btn--soft lh-btn--full"
                >
                  Browse Catalog
                </a>
              </div>
            )}
          </div>
        </section>

        {/* B. Learning Statistics */}
        <section className="lh-stats-grid" aria-label="Learning statistics">
          <div className="lh-stat-tile">
            <div className="lh-stat-tile__icon lh-stat-tile__icon--violet" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
              </svg>
            </div>
            <div>
              <p className="lh-stat-tile__value">{learningStats.enrolledCount}</p>
              <p className="lh-stat-tile__label">Enrolled Courses</p>
            </div>
          </div>

          <div className="lh-stat-tile">
            <div className="lh-stat-tile__icon lh-stat-tile__icon--navy" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div>
              <p className="lh-stat-tile__value">{learningStats.completedLessonsCount}</p>
              <p className="lh-stat-tile__label">Completed Lessons</p>
            </div>
          </div>

          <div className="lh-stat-tile">
            <div className="lh-stat-tile__icon lh-stat-tile__icon--info" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>
            <div>
              <p className="lh-stat-tile__value">{learningStats.averageProgress}%</p>
              <p className="lh-stat-tile__label">Learning Progress</p>
            </div>
          </div>

          <div className="lh-stat-tile">
            <div className="lh-stat-tile__icon lh-stat-tile__icon--success" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="6" />
                <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
              </svg>
            </div>
            <div>
              <p className="lh-stat-tile__value">{learningStats.completedCoursesCount}</p>
              <p className="lh-stat-tile__label">Completed Courses</p>
            </div>
          </div>
        </section>

        {/* C. Continue Learning */}
        <section className="lh-section" aria-labelledby="continue-learning-heading">
          <div className="lh-section__header">
            <div>
              <h2 id="continue-learning-heading" className="lh-section__title">
                Continue Learning
              </h2>
              <p className="lh-section__subtitle">
                Pick up where you left off across your enrolled courses.
              </p>
            </div>
            {enrolledCourses.length > 0 && (
              <a href="#courses" className="lh-section__link">
                View all enrolled →
              </a>
            )}
          </div>

          {coursesLoading ? (
            <LoadingState count={3} message="Loading your courses..." />
          ) : enrolledCourses.length > 0 ? (
            <div className="lh-course-grid">
              {enrolledCourses.map((course) => (
                <CourseCard
                  key={getCourseKey(course)}
                  course={course}
                  variant="enrolled"
                  enrolled
                  progress={getCourseProgress(course)}
                  onContinue={handleContinueCourse}
                  onViewDetails={handleViewDetails}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              title="No enrolled courses yet"
              description="You haven't enrolled in any courses yet. Explore the catalog below to begin your learning journey."
              actionLabel="Explore Available Courses"
              actionHref="#available"
            />
          )}
        </section>

        {/* D. Recommended Courses */}
        <section className="lh-section" aria-labelledby="recommended-courses-heading">
          <div className="lh-section__header">
            <div>
              <h2 id="recommended-courses-heading" className="lh-section__title">
                Recommended Courses
              </h2>
              <p className="lh-section__subtitle">
                Popular courses available to expand your skills.
              </p>
            </div>
            <a href="#available" className="lh-section__link">
              Explore full catalog →
            </a>
          </div>

          {coursesLoading ? (
            <LoadingState count={3} message="Loading recommended courses..." />
          ) : recommendedCourses.length > 0 ? (
            <div className="lh-course-grid">
              {recommendedCourses.map((course) => (
                <CourseCard
                  key={getCourseKey(course)}
                  course={course}
                  variant="catalog"
                  enrolled={false}
                  onEnroll={handleEnroll}
                  onViewDetails={handleViewDetails}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              title="All available courses enrolled"
              description="Great job! You have enrolled in all currently published courses."
              actionLabel="Go to My Courses"
              actionHref="#courses"
            />
          )}
        </section>
      </div>
    </div>
  );
}

export default StudentDashboard;
