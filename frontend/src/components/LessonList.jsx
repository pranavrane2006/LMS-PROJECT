import { formatDurationMinutes, getLessonKey } from "../utils/courseHelpers";
import "./LessonList.css";

function getLessonType(lesson) {
  if (typeof lesson?.videoUrl === "string" && lesson.videoUrl.trim()) {
    return "Video";
  }
  if (typeof lesson?.content === "string" && lesson.content.trim()) {
    return "Reading";
  }
  return null;
}

function LessonList({
  lessons = [],
  activeLessonId = null,
  completedLessonIds = [],
  mode = "interactive",
  onSelectLesson,
}) {
  if (!Array.isArray(lessons) || lessons.length === 0) {
    return null;
  }

  return (
    <ol className={`lh-lesson-list lh-lesson-list--${mode}`}>
      {lessons.map((lesson, index) => {
        const id = getLessonKey(lesson);
        const isActive =
          mode === "interactive" &&
          Boolean(activeLessonId && id === String(activeLessonId));
        const isCompleted = Boolean(id && completedLessonIds.includes(id));
        const durationLabel = formatDurationMinutes(lesson?.duration);
        const typeLabel = getLessonType(lesson);
        const orderNumber =
          typeof lesson?.order === "number" && lesson.order > 0
            ? lesson.order
            : index + 1;

        const rowBody = (
          <>
            <span
              className={`lh-lesson-item__marker ${
                isCompleted ? "is-completed" : ""
              } ${isActive ? "is-active" : ""}`}
              aria-hidden="true"
            >
              {isCompleted ? (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                orderNumber
              )}
            </span>

            <span className="lh-lesson-item__content">
              <span className="lh-lesson-item__title">
                {lesson?.title || `Lesson ${orderNumber}`}
              </span>

              {(typeLabel || durationLabel) && (
                <span className="lh-lesson-item__meta">
                  {typeLabel && (
                    <span className="lh-lesson-item__type">{typeLabel}</span>
                  )}
                  {durationLabel && (
                    <span className="lh-lesson-item__duration">
                      {durationLabel}
                    </span>
                  )}
                </span>
              )}
            </span>

            {isActive && (
              <span className="lh-lesson-item__status" aria-hidden="true">
                Playing
              </span>
            )}
          </>
        );

        return (
          <li key={id || index} className="lh-lesson-list__row">
            {mode === "interactive" ? (
              <button
                type="button"
                className={`lh-lesson-item ${isActive ? "is-active" : ""} ${
                  isCompleted ? "is-completed" : ""
                }`}
                onClick={() => onSelectLesson?.(lesson)}
                aria-current={isActive ? "step" : undefined}
              >
                {rowBody}
              </button>
            ) : (
              <div
                className={`lh-lesson-item lh-lesson-item--preview ${
                  isCompleted ? "is-completed" : ""
                }`}
              >
                {rowBody}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default LessonList;
