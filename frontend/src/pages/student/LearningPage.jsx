import { useEffect, useMemo, useRef, useState } from "react";
import Badge from "../../components/common/Badge";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import LessonList from "../../components/LessonList";
import ProgressBar from "../../components/ProgressBar";
import { useStudent } from "../../context/StudentContext";
import { getCourseById, getLessonById } from "../../services/courseService";
import { enrollInCourse } from "../../services/enrollmentService";
import {
  trackLessonProgress,
  getCourseProgress as fetchCourseProgress,
} from "../../services/progressService";
import { downloadCertificate } from "../../services/certificateService";
import {
  formatDurationMinutes,
  getCourseKey,
  getLessonKey,
  navigateToHash,
} from "../../utils/courseHelpers";
import "./LearningPage.css";

function isSafeUrl(url) {
  if (typeof url !== "string") {
    return false;
  }
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/");
}

function getEmbedUrl(url) {
  if (!isSafeUrl(url)) {
    return null;
  }

  try {
    const parsed = new URL(url, window.location.origin);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/embed/")) {
        return url;
      }
      const videoId = parsed.searchParams.get("v");
      if (videoId) {
        return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`;
      }
    }

    if (host === "youtu.be") {
      const videoId = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      if (videoId) {
        return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`;
      }
    }

    if (host === "vimeo.com") {
      const videoId = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      if (videoId && /^\d+$/.test(videoId)) {
        return `https://player.vimeo.com/video/${videoId}`;
      }
    }
  } catch {
    return null;
  }

  return null;
}

function LearningPage({
  courseId: routeCourseId,
  lessonId: routeLessonId,
  onNotify,
}) {
  const {
    courses,
    coursesLoading,
    usingFallbackCourses,
    enrolledCourses,
    lessonsByCourse,
    lessonErrorsByCourse,
    completedLessonsByCourse,
    lastVisited,
    lastLessonByCourse,
    isEnrolled,
    enrollCourse,
    loadLessonsForCourse,
    isLessonCompleted,
    markLessonComplete,
    trackLastVisited,
    getCourseProgress,
  } = useStudent();

  const resolvedCourseId =
    routeCourseId ||
    lastVisited?.courseId ||
    getCourseKey(enrolledCourses[0]) ||
    getCourseKey(courses[0]);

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

  const [manualSelection, setManualSelection] = useState({
    courseId: null,
    lessonId: null,
  });

  const [hydratedLessonState, setHydratedLessonState] = useState({
    id: null,
    lesson: null,
  });

  const [failedVideoKey, setFailedVideoKey] = useState(null);
  const lastProgressSentRef = useRef(0);
  const trackingRequestRef = useRef(false);
  const [serverProgressState, setServerProgressState] = useState({ id: null, data: null });
  const [isDownloadingCertificate, setIsDownloadingCertificate] = useState(false);

  // Fetch authoritative course details from backend when applicable.
  useEffect(() => {
    if (!resolvedCourseId || coursesLoading || usingFallbackCourses) {
      return undefined;
    }

    const controller = new AbortController();

    async function fetchCourse() {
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
          error: error?.message || "Unable to load course.",
          done: true,
        });
      }
    }

    fetchCourse();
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

  const activeId = getCourseKey(activeCourse);

  // Load lessons for the active course when backend mode is active.
  useEffect(() => {
    if (!activeId || usingFallbackCourses || Array.isArray(lessonsByCourse[activeId])) {
      return;
    }

    loadLessonsForCourse(activeId);
  }, [activeId, usingFallbackCourses, lessonsByCourse, loadLessonsForCourse]);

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

  // Determine the active lesson (explicit selection -> URL param -> last visited -> first lesson).
  const activeLessonFromList = useMemo(() => {
    if (lessons.length === 0) {
      return null;
    }

    const candidates = [
      manualSelection.courseId === activeId ? manualSelection.lessonId : null,
      routeLessonId,
      lastLessonByCourse[activeId],
      lastVisited?.courseId === activeId ? lastVisited.lessonId : null,
    ].filter(Boolean);

    for (const candidateId of candidates) {
      const found = lessons.find(
        (item) => getLessonKey(item) === String(candidateId)
      );
      if (found) {
        return found;
      }
    }

    return lessons[0];
  }, [lessons, manualSelection, activeId, routeLessonId, lastLessonByCourse, lastVisited]);

  const activeLessonId = getLessonKey(activeLessonFromList);

  useEffect(() => {
    lastProgressSentRef.current = 0;
    trackingRequestRef.current = false;
  }, [activeId, activeLessonId]);

  // Fetch single lesson detail via getLessonById when running against backend.
  useEffect(() => {
    if (!activeLessonId || usingFallbackCourses) {
      return undefined;
    }

    const controller = new AbortController();

    async function fetchLessonDetail() {
      try {
        const lesson = await getLessonById(activeLessonId, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setHydratedLessonState({
            id: activeLessonId,
            lesson,
          });
        }
      } catch {
        // Silently fall back to the already-loaded lesson entry from lessonsByCourse.
      }
    }

    fetchLessonDetail();
    return () => controller.abort();
  }, [activeLessonId, usingFallbackCourses]);

  // Persist last visited course & lesson in StudentContext.
  useEffect(() => {
    if (!activeId || !activeLessonId) {
      return;
    }

    if (
      lastVisited?.courseId !== activeId ||
      lastVisited?.lessonId !== activeLessonId
    ) {
      trackLastVisited(activeId, activeLessonId);
    }
  }, [activeId, activeLessonId, lastVisited, trackLastVisited]);

  const activeLesson =
    hydratedLessonState.id === activeLessonId && hydratedLessonState.lesson
      ? hydratedLessonState.lesson
      : activeLessonFromList;

  const currentIndex = useMemo(() => {
    if (!activeLessonId) {
      return -1;
    }
    return lessons.findIndex((item) => getLessonKey(item) === activeLessonId);
  }, [lessons, activeLessonId]);

  const hasPrevious = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < lessons.length - 1;

  const enrolled = activeId ? isEnrolled(activeId) : false;

  // Load authoritative progress from the backend for certificate eligibility.
  useEffect(() => {
    if (!activeId || !enrolled || usingFallbackCourses) {
      setServerProgressState({ id: activeId || null, data: null });
      return undefined;
    }

    let cancelled = false;
    async function loadProgress() {
      try {
        const data = await fetchCourseProgress(activeId);
        if (!cancelled) setServerProgressState({ id: activeId, data });
      } catch {
        if (!cancelled) setServerProgressState({ id: activeId, data: null });
      }
    }
    loadProgress();
    return () => { cancelled = true; };
  }, [activeId, enrolled, usingFallbackCourses]);

  async function handleDownloadCertificate() {
    if (!activeId || isDownloadingCertificate) return;
    setIsDownloadingCertificate(true);
    try {
      await downloadCertificate(activeId);
      onNotify?.("Your course certificate has been downloaded!", "success");
    } catch (error) {
      onNotify?.(error?.message || "Unable to download your certificate.", "error");
    } finally {
      setIsDownloadingCertificate(false);
    }
  }
  const completedIds = activeId ? completedLessonsByCourse[activeId] || [] : [];
  const localProgress = activeId
    ? getCourseProgress(activeCourse, lessons.length)
    : { completedCount: 0, totalLessons: 0, percentage: 0 };
  const serverProgress = serverProgressState.id === activeId ? serverProgressState.data : null;
  const progress = serverProgress?.success
    ? {
        completedCount: serverProgress.completedLessons ?? localProgress.completedCount,
        totalLessons: serverProgress.totalLessons ?? localProgress.totalLessons,
        percentage: serverProgress.percentage ?? localProgress.percentage,
      }
    : localProgress;
  const certificateAvailable =
    enrolled && serverProgress?.success === true && serverProgress.isCompleted === true;

  const serverLessonCompleted = Boolean(
    serverProgress?.success &&
    serverProgress.lessons?.some(
      (lesson) =>
        String(lesson._id) === String(activeLessonId) && lesson.completed
    )
  );

  const currentLessonCompleted =
    serverLessonCompleted ||
    (Boolean(activeId && activeLessonId) &&
      isLessonCompleted(activeId, activeLessonId));

  async function handleVideoTimeUpdate(event) {
    const video = event.currentTarget;

    if (
      !enrolled ||
      !activeId ||
      !activeLessonId ||
      !Number.isFinite(video.duration) ||
      video.duration <= 0
    ) {
      return;
    }

    const watchedSeconds = Math.floor(video.currentTime);
    const durationSeconds = Math.floor(video.duration);

    if (
      watchedSeconds - lastProgressSentRef.current < 5 &&
      watchedSeconds < durationSeconds * 0.98
    ) {
      return;
    }

    if (trackingRequestRef.current) return;

    trackingRequestRef.current = true;
    lastProgressSentRef.current = watchedSeconds;

    try {
      await trackLessonProgress(
        activeId,
        activeLessonId,
        watchedSeconds,
        durationSeconds
      );

      const updatedProgress = await fetchCourseProgress(activeId);
      setServerProgressState({ id: activeId, data: updatedProgress });
    } catch (error) {
      console.error("Video progress tracking failed:", error);
      lastProgressSentRef.current = Math.max(
        0,
        lastProgressSentRef.current - 5
      );
    } finally {
      trackingRequestRef.current = false;
    }
  }

  function selectLesson(lesson) {
    const id = getLessonKey(lesson);
    if (!activeId || !id) {
      return;
    }

    setManualSelection({ courseId: activeId, lessonId: id });
    trackLastVisited(activeId, id);
    if (routeLessonId) {
      navigateToHash(
        `#learning/${encodeURIComponent(activeId)}/${encodeURIComponent(id)}`
      );
    }
  }

  function handlePreviousLesson() {
    if (hasPrevious) {
      selectLesson(lessons[currentIndex - 1]);
    }
  }

  function handleNextLesson() {
    if (hasNext) {
      selectLesson(lessons[currentIndex + 1]);
    }
  }

  async function handleEnroll() {
  if (!activeCourse || !activeId) return;

  try {
    const result = await enrollInCourse(activeId);

    if (result.success) {
      const localResult = enrollCourse(activeCourse);
      onNotify?.(
        result.message || localResult.message || "Successfully enrolled!",
        "success"
      );
    } else {
      onNotify?.(result.message || "Enrollment failed.", "error");
    }
  } catch (error) {
    onNotify?.(error.message || "Unable to enroll in this course.", "error");
  }
}

 

  if (coursesLoading || isFetchingRemoteCourse) {
    return (
      <div className="lh-page">
        <div className="lh-container">
          <LoadingState variant="spinner" message="Opening learning workspace..." />
        </div>
      </div>
    );
  }

  if (!activeCourse) {
    return (
      <div className="lh-page">
        <div className="lh-container">
          <EmptyState
            title={courseFetchError ? "Unable to open course" : "No course selected"}
            description={
              courseFetchError ||
              "Select a valid course from My Courses or Explore Courses to start learning."
            }
            actionLabel="Go to My Courses"
            actionHref="#courses"
            secondaryActionLabel="Explore Courses"
            secondaryActionHref="#available"
          />
        </div>
      </div>
    );
  }

  const rawVideoUrl =
    typeof activeLesson?.videoUrl === "string" ? activeLesson.videoUrl.trim() : "";
  const validVideoUrl = isSafeUrl(rawVideoUrl) ? rawVideoUrl : "";
  const embedVideoUrl = validVideoUrl ? getEmbedUrl(validVideoUrl) : null;
  const videoFailed = Boolean(activeLessonId && failedVideoKey === activeLessonId);

  const hasTextContent =
    typeof activeLesson?.content === "string" && activeLesson.content.trim() !== "";
  const hasDescription =
    typeof activeLesson?.description === "string" &&
    activeLesson.description.trim() !== "";
  const lessonDuration = formatDurationMinutes(activeLesson?.duration);

  const hasInvalidRouteLesson =
    Boolean(routeLessonId) &&
    lessons.length > 0 &&
    !lessons.some((item) => getLessonKey(item) === String(routeLessonId)) &&
    manualSelection.courseId !== activeId;

  return (
    <div className="lh-page lh-learning-page">
      <div className="lh-container lh-learning-stack">
        {/* Workspace Header */}
        <header className="lh-workspace-header">
          <div className="lh-workspace-header__left">
            <div className="lh-workspace-header__links">
              <a
                href={`#details/${encodeURIComponent(activeId)}`}
                className="lh-workspace-back"
              >
                ← Course Details
              </a>
              <span className="lh-workspace-sep" aria-hidden="true">•</span>
              <a href="#courses" className="lh-workspace-back">
                My Courses
              </a>
            </div>
            <h1 className="lh-workspace-header__title">{activeCourse.title}</h1>
          </div>

          <div className="lh-workspace-header__progress">
            {lessons.length > 0 ? (
              <ProgressBar
                percentage={progress.percentage}
                label="Course Progress"
                sublabel={`${progress.completedCount} of ${progress.totalLessons} lessons completed`}
                size="md"
              />
            ) : (
              <span className="lh-workspace-header__no-lessons">
                No lessons published yet
              </span>
            )}
          </div>
        </header>

        {certificateAvailable && (
          <div className="lh-enroll-banner" role="region" aria-label="Course certificate">
            <p className="lh-enroll-banner__text">
              Congratulations! You have completed all lessons in this course.
            </p>
            <button
              type="button"
              className="lh-btn lh-btn--primary lh-btn--sm"
              onClick={handleDownloadCertificate}
              disabled={isDownloadingCertificate}
            >
              {isDownloadingCertificate ? "Preparing Certificate..." : "Download Certificate (PDF)"}
            </button>
          </div>
        )}

        {!enrolled && (
          <div className="lh-enroll-banner" role="region" aria-label="Course enrollment status">
            <p className="lh-enroll-banner__text">
              You are previewing this course. Enroll to save it to My Courses.
            </p>
            <button
              type="button"
              className="lh-btn lh-btn--primary lh-btn--sm"
              onClick={handleEnroll}
            >
              Enroll Now
            </button>
          </div>
        )}

        {hasInvalidRouteLesson && (
          <div className="lh-warning-banner" role="alert">
            Requested lesson was not found in this course. Showing{" "}
            <strong>{activeLesson?.title || "the first lesson"}</strong> instead.
          </div>
        )}

        {lessonsLoading ? (
          <LoadingState variant="spinner" message="Loading course lessons..." />
        ) : lessonsError && lessons.length === 0 ? (
          <EmptyState
            title="Unable to load lessons"
            description={lessonsError}
            actionLabel="Retry Loading Lessons"
            onAction={() => loadLessonsForCourse(activeId, { force: true })}
            secondaryActionLabel="Back to Course Details"
            secondaryActionHref={`#details/${encodeURIComponent(activeId)}`}
          />
        ) : lessons.length === 0 ? (
          <EmptyState
            title="No lessons available yet"
            description={
              usingFallbackCourses
                ? "Lesson videos and reading content will appear here when connected to the LearnHub backend API."
                : "This course does not have any published lessons yet. Check back once the instructor adds lessons."
            }
            actionLabel="Back to Course Details"
            actionHref={`#details/${encodeURIComponent(activeId)}`}
            secondaryActionLabel="Explore Other Courses"
            secondaryActionHref="#available"
          />
        ) : (
          <div className="lh-workspace-grid">
            {/* Main Lesson Stage */}
            <section className="lh-lesson-stage" aria-label="Active lesson content">
              <div className="lh-lesson-stage__header">
                <div className="lh-lesson-stage__badges">
                  <Badge variant="violet">
                    Lesson {currentIndex + 1} of {lessons.length}
                  </Badge>
                  {lessonDuration && <Badge variant="neutral">{lessonDuration}</Badge>}
                  {currentLessonCompleted && (
                    <Badge variant="success">Completed ✓</Badge>
                  )}
                </div>

                <h2 className="lh-lesson-stage__title">
                  {activeLesson?.title || `Lesson ${currentIndex + 1}`}
                </h2>
              </div>

              {/* Video Player (if valid videoUrl exists) */}
              {validVideoUrl && (
                <div className="lh-lesson-media">
                  {embedVideoUrl ? (
                    <div className="lh-video-frame">
                      <iframe
                        key={activeLessonId}
                        src={embedVideoUrl}
                        title={activeLesson?.title || "Lesson video"}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : !videoFailed ? (
                    <video
                      key={activeLessonId}
                      className="lh-video-player"
                      src={validVideoUrl}
                      controls
                      preload="metadata"
                      onTimeUpdate={handleVideoTimeUpdate}
                      onPause={handleVideoTimeUpdate}
                      onEnded={handleVideoTimeUpdate}
                      onError={() => setFailedVideoKey(activeLessonId)}
                    >
                      Your browser does not support embedded video playback.
                    </video>
                  ) : (
                    <div className="lh-video-fallback">
                      <p>
                        Unable to play this video directly in the browser player.
                      </p>
                      <a
                        href={validVideoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lh-btn lh-btn--secondary lh-btn--sm"
                      >
                        Open Video Source
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Lesson Text / Overview Content */}
              {(hasDescription || hasTextContent) ? (
                <div className="lh-lesson-body">
                  {hasDescription && (
                    <div className="lh-lesson-block">
                      <h3 className="lh-lesson-block__heading">Lesson Overview</h3>
                      <p className="lh-lesson-block__text">
                        {activeLesson.description}
                      </p>
                    </div>
                  )}

                  {hasTextContent && (
                    <div className="lh-lesson-block">
                      <h3 className="lh-lesson-block__heading">Lesson Notes</h3>
                      <div className="lh-lesson-block__prose">
                        {activeLesson.content}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                !validVideoUrl && (
                  <EmptyState
                    compact
                    title="Lesson content unavailable"
                    description="No video URL or reading content has been added for this lesson yet."
                  />
                )
              )}

              {/* Lesson Navigation & Completion Controls */}
              <div className="lh-lesson-controls">
                <button
                  type="button"
                  className="lh-btn lh-btn--secondary"
                  onClick={handlePreviousLesson}
                  disabled={!hasPrevious}
                >
                  ← Previous Lesson
                </button>

                <span className="lh-lesson-completion-status" aria-live="polite">
                  {currentLessonCompleted
                    ? "Completed ✓"
                    : enrolled
                      ? "Progress saves automatically as you watch"
                      : "Enroll to save your progress"}
                </span>

                <button
                  type="button"
                  className="lh-btn lh-btn--navy"
                  onClick={handleNextLesson}
                  disabled={!hasNext}
                >
                  Next Lesson →
                </button>
              </div>
            </section>

            {/* Curriculum Sidebar */}
            <aside
              className="lh-curriculum-sidebar"
              aria-label="Course curriculum sidebar"
            >
              <div className="lh-curriculum-sidebar__header">
                <h2 className="lh-curriculum-sidebar__title">
                  Course Curriculum
                </h2>
                <span className="lh-curriculum-sidebar__count">
                  {progress.completedCount}/{lessons.length} done
                </span>
              </div>

              <div className="lh-curriculum-sidebar__list">
                <LessonList
                  lessons={lessons}
                  activeLessonId={activeLessonId}
                  completedLessonIds={completedIds}
                  mode="interactive"
                  onSelectLesson={selectLesson}
                />
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default LearningPage;
