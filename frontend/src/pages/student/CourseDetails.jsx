import { useEffect, useMemo, useState } from "react";
import Badge from "../../components/common/Badge";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import LessonList from "../../components/LessonList";
import ProgressBar from "../../components/ProgressBar";
import { useStudent } from "../../context/StudentContext";
import { getCourseById } from "../../services/courseService";
import {
  formatDurationMinutes,
  formatPrice,
  getCourseKey,
  getInstructorLabel,
  navigateToHash,
} from "../../utils/courseHelpers";
import "./CourseDetails.css";

function formatTotalDuration(lessons) {
  if (!Array.isArray(lessons) || lessons.length === 0) {
    return null;
  }

  const totalMinutes = lessons.reduce(
    (sum, item) =>
      sum + (typeof item?.duration === "number" && item.duration > 0 ? item.duration : 0),
    0
  );

  return formatDurationMinutes(totalMinutes);
}

function CourseDetails({ courseId: routeCourseId, onNotify }) {
  const {
    courses,
    coursesLoading,
    usingFallbackCourses,
    lessonsByCourse,
    lessonErrorsByCourse,
    completedLessonsByCourse,
    lastVisited,
    isEnrolled,
    enrollCourse,
    loadLessonsForCourse,
    trackLastVisited,
    getCourseProgress,
  } = useStudent();

  const resolvedCourseId =
    routeCourseId || lastVisited?.courseId || getCourseKey(courses[0]);

  const courseFromContext = useMemo(
    () =>
      courses.find((item) => getCourseKey(item) === String(resolvedCourseId)) ||
      null,
    [courses, resolvedCourseId]
  );

  const [fetchedCourseState, setFetchedCourseState] = useState({
    id: null,
    course: null,
    error: null,
    done: false,
  });
  const [failedImgCourseId, setFailedImgCourseId] = useState(null);

  // Fetch authoritative course details from backend via getCourseById when applicable.
  useEffect(() => {
    if (!resolvedCourseId || coursesLoading || usingFallbackCourses) {
      return undefined;
    }

    const controller = new AbortController();

    async function fetchDetail() {
      try {
        const course = await getCourseById(resolvedCourseId, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setFetchedCourseState({
            id: resolvedCourseId,
            course,
            error: null,
            done: true,
          });
        }
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) {
          return;
        }
        setFetchedCourseState({
          id: resolvedCourseId,
          course: null,
          error: error?.message || "Unable to load course details.",
          done: true,
        });
      }
    }

    fetchDetail();
    return () => controller.abort();
  }, [resolvedCourseId, coursesLoading, usingFallbackCourses]);

  const activeCourse =
    fetchedCourseState.id === resolvedCourseId && fetchedCourseState.course
      ? fetchedCourseState.course
      : courseFromContext;

  const isFetchingRemoteCourse =
    Boolean(resolvedCourseId) &&
    !coursesLoading &&
    !usingFallbackCourses &&
    !courseFromContext &&
    fetchedCourseState.id !== resolvedCourseId;

  const courseFetchError =
    !activeCourse &&
    fetchedCourseState.id === resolvedCourseId &&
    fetchedCourseState.done
      ? fetchedCourseState.error
      : null;

  // Load lessons for the active course when backend mode is active.
  useEffect(() => {
    const id = getCourseKey(activeCourse);
    if (!id || usingFallbackCourses || Array.isArray(lessonsByCourse[id])) {
      return;
    }

    loadLessonsForCourse(id);
  }, [activeCourse, usingFallbackCourses, lessonsByCourse, loadLessonsForCourse]);

  const activeId = getCourseKey(activeCourse);
  const imgFailed = Boolean(activeId && failedImgCourseId === activeId);

  const lessons = useMemo(() => {
    if (!activeId) {
      return [];
    }
    if (Array.isArray(lessonsByCourse[activeId])) {
      return lessonsByCourse[activeId];
    }
    if (Array.isArray(activeCourse?.lessons)) {
      return activeCourse.lessons;
    }
    return [];
  }, [activeId, lessonsByCourse, activeCourse]);

  const lessonsLoading =
    Boolean(activeId) &&
    !usingFallbackCourses &&
    !Array.isArray(lessonsByCourse[activeId]) &&
    !lessonErrorsByCourse[activeId];

  const lessonsError = activeId ? lessonErrorsByCourse[activeId] : null;
  const enrolled = activeId ? isEnrolled(activeId) : false;
  const completedIds = activeId ? completedLessonsByCourse[activeId] || [] : [];
  const progress = activeId
    ? getCourseProgress(activeCourse, lessons.length)
    : { completedCount: 0, totalLessons: 0, percentage: 0 };

  const instructorLabel = getInstructorLabel(activeCourse?.instructor);
  const priceLabel = formatPrice(activeCourse?.price);
  const computedLessonDuration = formatTotalDuration(lessons);
  const displayDuration = activeCourse?.duration || computedLessonDuration;

  function handleEnroll() {
    if (!activeCourse) {
      return;
    }
    const result = enrollCourse(activeCourse);
    onNotify?.(result.message, result.enrolled ? "success" : "info");
  }

  function handleOpenLearning() {
    if (!activeId) {
      return;
    }
    trackLastVisited(activeId);
    navigateToHash(`#learning/${encodeURIComponent(activeId)}`);
  }

  if (coursesLoading || isFetchingRemoteCourse) {
    return (
      <div className="lh-page">
        <div className="lh-container">
          <LoadingState variant="spinner" message="Loading course details..." />
        </div>
      </div>
    );
  }

  if (!activeCourse) {
    return (
      <div className="lh-page">
        <div className="lh-container">
          <EmptyState
            title={courseFetchError ? "Unable to load course" : "Course not found"}
            description={
              courseFetchError ||
              "The selected course could not be found. Browse our catalog to pick an available course."
            }
            actionLabel="Explore Available Courses"
            actionHref="#available"
            secondaryActionLabel="Back to Dashboard"
            secondaryActionHref="#dashboard"
          />
        </div>
      </div>
    );
  }

  const startLabel =
    progress.completedCount > 0 ? "Continue Learning" : "Start Learning";

  return (
    <div className="lh-page lh-details-page">
      <div className="lh-container lh-details-stack">
        <nav className="lh-breadcrumb" aria-label="Breadcrumb">
          <a href="#available" className="lh-breadcrumb__link">
            ← Explore Courses
          </a>
          <span className="lh-breadcrumb__sep" aria-hidden="true">/</span>
          <span className="lh-breadcrumb__current">{activeCourse.title}</span>
        </nav>

        {/* Course Hero */}
        <section className="lh-course-hero">
          <div className="lh-course-hero__main">
            <div className="lh-course-hero__badges">
              {activeCourse.category && (
                <Badge variant="violet">{activeCourse.category}</Badge>
              )}
              {activeCourse.level && (
                <Badge variant="glass">{activeCourse.level}</Badge>
              )}
              <Badge variant={enrolled ? "success" : "warning"}>
                {enrolled ? "Enrolled" : "Not Enrolled"}
              </Badge>
            </div>

            <h1 className="lh-course-hero__title">{activeCourse.title}</h1>

            {activeCourse.description && (
              <p className="lh-course-hero__desc">{activeCourse.description}</p>
            )}

            <div className="lh-course-hero__meta">
              {instructorLabel && (
                <div className="lh-course-hero__meta-item">
                  <span className="lh-course-hero__meta-label">Instructor</span>
                  <span className="lh-course-hero__meta-value">{instructorLabel}</span>
                </div>
              )}

              {displayDuration && (
                <div className="lh-course-hero__meta-item">
                  <span className="lh-course-hero__meta-label">Duration</span>
                  <span className="lh-course-hero__meta-value">{displayDuration}</span>
                </div>
              )}

              {lessons.length > 0 && (
                <div className="lh-course-hero__meta-item">
                  <span className="lh-course-hero__meta-label">Lessons</span>
                  <span className="lh-course-hero__meta-value">
                    {lessons.length} {lessons.length === 1 ? "Lesson" : "Lessons"}
                  </span>
                </div>
              )}

              {priceLabel && (
                <div className="lh-course-hero__meta-item">
                  <span className="lh-course-hero__meta-label">Access</span>
                  <span className="lh-course-hero__meta-value">{priceLabel}</span>
                </div>
              )}
            </div>
          </div>

          <aside className="lh-enroll-panel">
            <div className="lh-enroll-panel__media">
              {activeCourse.thumbnail && !imgFailed ? (
                <img
                  src={activeCourse.thumbnail}
                  alt={activeCourse.title}
                  className="lh-enroll-panel__img"
                  onError={() => setFailedImgCourseId(activeId)}
                />
              ) : (
                <div className="lh-enroll-panel__banner" aria-hidden="true">
                  <span className="lh-enroll-panel__banner-tag">LearnHub Course</span>
                  <span className="lh-enroll-panel__banner-title">
                    {activeCourse.title}
                  </span>
                </div>
              )}
            </div>

            <div className="lh-enroll-panel__body">
              <div className="lh-enroll-panel__status-row">
                <span className="lh-enroll-panel__status-label">Status</span>
                <Badge variant={enrolled ? "success" : "neutral"} size="md">
                  {enrolled ? "Enrolled" : "Open for Enrollment"}
                </Badge>
              </div>

              {enrolled && lessons.length > 0 && (
                <ProgressBar
                  percentage={progress.percentage}
                  label="Your Progress"
                  sublabel={`${progress.completedCount} of ${progress.totalLessons} lessons completed`}
                  size="md"
                />
              )}

              {enrolled ? (
                <div className="lh-enroll-panel__actions">
                  <button
                    type="button"
                    className="lh-btn lh-btn--primary lh-btn--lg lh-btn--full"
                    onClick={handleOpenLearning}
                  >
                    {startLabel}
                  </button>
                  <a
                    href="#courses"
                    className="lh-btn lh-btn--secondary lh-btn--full"
                  >
                    Go to My Courses
                  </a>
                </div>
              ) : (
                <div className="lh-enroll-panel__actions">
                  <button
                    type="button"
                    className="lh-btn lh-btn--primary lh-btn--lg lh-btn--full"
                    onClick={handleEnroll}
                  >
                    Enroll Now
                  </button>
                  <p className="lh-enroll-panel__hint">
                    Enroll to save this course to My Courses and track your lesson progress.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* Curriculum & Overview Grid */}
        <div className="lh-details-grid">
          <section className="lh-details-card" aria-labelledby="curriculum-heading">
            <div className="lh-details-card__header">
              <div>
                <h2 id="curriculum-heading" className="lh-details-card__title">
                  Course Curriculum
                </h2>
                <p className="lh-details-card__subtitle">
                  {lessons.length > 0
                    ? `${lessons.length} structured ${
                        lessons.length === 1 ? "lesson" : "lessons"
                      } in this course`
                    : "Published lessons for this course"}
                </p>
              </div>
              {lessonsError && (
                <button
                  type="button"
                  className="lh-btn lh-btn--secondary lh-btn--sm"
                  onClick={() => loadLessonsForCourse(activeId, { force: true })}
                >
                  Retry
                </button>
              )}
            </div>

            {lessonsLoading ? (
              <LoadingState variant="spinner" message="Loading curriculum..." />
            ) : lessonsError && lessons.length === 0 ? (
              <EmptyState
                compact
                title="Could not load curriculum"
                description={lessonsError}
                actionLabel="Retry Loading Lessons"
                onAction={() => loadLessonsForCourse(activeId, { force: true })}
              />
            ) : lessons.length > 0 ? (
              <LessonList
                lessons={lessons}
                completedLessonIds={completedIds}
                mode="preview"
              />
            ) : (
              <EmptyState
                compact
                title="No lessons published yet"
                description={
                  usingFallbackCourses
                    ? "Lesson modules will appear automatically when connected to the LearnHub backend course API."
                    : "The instructor has not added lessons to this course yet."
                }
                actionLabel={enrolled ? "Open Learning Workspace" : undefined}
                onAction={enrolled ? handleOpenLearning : undefined}
              />
            )}
          </section>

          <aside className="lh-details-card lh-overview-card">
            <h2 className="lh-details-card__title">Course Overview</h2>

            <dl className="lh-fact-list">
              {instructorLabel && (
                <div className="lh-fact-list__row">
                  <dt>Instructor</dt>
                  <dd>{instructorLabel}</dd>
                </div>
              )}
              {activeCourse.category && (
                <div className="lh-fact-list__row">
                  <dt>Category</dt>
                  <dd>{activeCourse.category}</dd>
                </div>
              )}
              {activeCourse.level && (
                <div className="lh-fact-list__row">
                  <dt>Difficulty</dt>
                  <dd>{activeCourse.level}</dd>
                </div>
              )}
              {displayDuration && (
                <div className="lh-fact-list__row">
                  <dt>Duration</dt>
                  <dd>{displayDuration}</dd>
                </div>
              )}
              {lessons.length > 0 && (
                <div className="lh-fact-list__row">
                  <dt>Curriculum</dt>
                  <dd>
                    {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}
                  </dd>
                </div>
              )}
              {priceLabel && (
                <div className="lh-fact-list__row">
                  <dt>Price</dt>
                  <dd>{priceLabel}</dd>
                </div>
              )}
              <div className="lh-fact-list__row">
                <dt>Enrollment</dt>
                <dd>{enrolled ? "Enrolled" : "Not enrolled"}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default CourseDetails;
