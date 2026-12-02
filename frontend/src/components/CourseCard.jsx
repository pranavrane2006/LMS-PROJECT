import { useState } from "react";
import {
  formatPrice,
  getCourseKey,
  getInstructorLabel,
} from "../utils/courseHelpers";
import Badge from "./common/Badge";
import ProgressBar from "./ProgressBar";
import "./CourseCard.css";

const COVER_THEMES = [
  "linear-gradient(135deg, #25245b 0%, #6257d9 100%)",
  "linear-gradient(135deg, #1b1a46 0%, #4940b5 100%)",
  "linear-gradient(135deg, #2f2c72 0%, #776de3 100%)",
  "linear-gradient(135deg, #22285c 0%, #5162d6 100%)",
  "linear-gradient(135deg, #2c2159 0%, #6d4cd1 100%)",
];

function getThemeIndex(key) {
  const str = String(key || "learnhub");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % COVER_THEMES.length;
  }
  return Math.abs(hash);
}

function getInitials(text) {
  const words = String(text || "LH")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function CourseCard({
  course,
  title: legacyTitle,
  instructor: legacyInstructor,
  progress = 0,
  variant = "catalog",
  enrolled = false,
  onEnroll,
  onUnenroll,
  onContinue,
  onViewDetails,
}) {
  const [failedThumbKey, setFailedThumbKey] = useState(null);

  const courseData = course || {
    title: legacyTitle,
    instructor: legacyInstructor,
  };

  const title = courseData.title || "Untitled Course";
  const courseKey = getCourseKey(courseData) || title;
  const imgFailed = failedThumbKey === courseKey;
  const description = courseData.description || "";
  const instructorLabel = getInstructorLabel(
    courseData.instructor,
    "LearnHub Instructor"
  );
  const category = courseData.category;
  const level = courseData.level;
  const duration = courseData.duration;
  const priceLabel = formatPrice(courseData.price);
  const thumbnail = courseData.thumbnail;

  const progressInfo =
    typeof progress === "object" && progress !== null
      ? progress
      : {
          percentage: Number(progress) || 0,
          completedCount: null,
          totalLessons: null,
        };

  const isCompleted =
    progressInfo.totalLessons > 0 && progressInfo.percentage === 100;

  const coverStyle = {
    background: COVER_THEMES[getThemeIndex(courseData._id ?? courseData.id ?? title)],
  };

  const lessonSummary = (() => {
    if (progressInfo.totalLessons > 0) {
      return `${progressInfo.completedCount} of ${progressInfo.totalLessons} lessons completed`;
    }
    if (progressInfo.completedCount > 0) {
      return `${progressInfo.completedCount} lessons completed`;
    }
    return "Ready to start learning";
  })();

  return (
    <article className="lh-card">
      <div className="lh-card__media" style={!thumbnail || imgFailed ? coverStyle : undefined}>
        {thumbnail && !imgFailed ? (
          <img
            src={thumbnail}
            alt={title}
            className="lh-card__img"
            loading="lazy"
            onError={() => setFailedThumbKey(courseKey)}
          />
        ) : (
          <div className="lh-card__cover-content" aria-hidden="true">
            <span className="lh-card__cover-orb lh-card__cover-orb--one" />
            <span className="lh-card__cover-orb lh-card__cover-orb--two" />
            <span className="lh-card__monogram">{getInitials(title)}</span>
          </div>
        )}

        <div className="lh-card__media-badges">
          {category && <Badge variant="glass">{category}</Badge>}

          {variant === "enrolled" && isCompleted && (
            <Badge variant="success">Completed</Badge>
          )}

          {variant === "catalog" && enrolled && (
            <Badge variant="success">Enrolled</Badge>
          )}

          {variant === "catalog" && !enrolled && priceLabel && (
            <Badge variant={priceLabel === "Free" ? "success" : "navy"}>
              {priceLabel}
            </Badge>
          )}
        </div>
      </div>

      <div className="lh-card__body">
        <div className="lh-card__top">
          <h3 className="lh-card__title">{title}</h3>
          {description && <p className="lh-card__desc">{description}</p>}
        </div>

        <div className="lh-card__instructor">
          <span className="lh-card__avatar" aria-hidden="true">
            {getInitials(instructorLabel)}
          </span>
          <span className="lh-card__instructor-name">{instructorLabel}</span>
        </div>

        {(level || duration) && (
          <div className="lh-card__meta">
            {level && (
              <span className="lh-card__meta-item">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 20h.01" />
                  <path d="M7 20v-4" />
                  <path d="M12 20v-8" />
                  <path d="M17 20V8" />
                </svg>
                {level}
              </span>
            )}
            {duration && (
              <span className="lh-card__meta-item">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                {duration}
              </span>
            )}
          </div>
        )}

        {variant === "enrolled" && (
          <div className="lh-card__progress">
            <ProgressBar
              percentage={progressInfo.percentage}
              label="Course progress"
              sublabel={lessonSummary}
              size="sm"
            />
          </div>
        )}

        <div className="lh-card__actions">
          {variant === "enrolled" ? (
            <>
              <button
                type="button"
                className="lh-btn lh-btn--primary lh-btn--full"
                onClick={() => onContinue?.(courseData)}
              >
                {isCompleted ? "Review Course" : "Continue Learning"}
              </button>

              {(onViewDetails || onUnenroll) && (
                <div className="lh-card__secondary-row">
                  {onViewDetails && (
                    <button
                      type="button"
                      className="lh-btn lh-btn--secondary lh-btn--sm lh-card__secondary-btn"
                      onClick={() => onViewDetails(courseData)}
                    >
                      View Details
                    </button>
                  )}
                  {onUnenroll && (
                    <button
                      type="button"
                      className="lh-btn lh-btn--danger-outline lh-btn--sm lh-card__secondary-btn"
                      onClick={() => onUnenroll(courseData)}
                    >
                      Unenroll
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              {enrolled ? (
                <button
                  type="button"
                  className="lh-btn lh-btn--soft lh-btn--full"
                  onClick={() => onContinue?.(courseData)}
                >
                  Continue Learning
                </button>
              ) : (
                <button
                  type="button"
                  className="lh-btn lh-btn--primary lh-btn--full"
                  onClick={() => onEnroll?.(courseData)}
                >
                  Enroll Now
                </button>
              )}

              {onViewDetails && (
                <button
                  type="button"
                  className="lh-btn lh-btn--secondary lh-btn--sm lh-btn--full"
                  onClick={() => onViewDetails(courseData)}
                >
                  View Details
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export default CourseCard;
