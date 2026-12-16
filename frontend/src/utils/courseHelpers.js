/**
 * Extracts a normalized string identifier from a course object or ID.
 */
export function getCourseKey(course) {
  if (!course) {
    return "";
  }
  if (typeof course === "object") {
    return String(course._id ?? course.id ?? "");
  }
  return String(course);
}

/**
 * Extracts a normalized string identifier from a lesson object or ID.
 */
export function getLessonKey(lesson) {
  if (!lesson) {
    return "";
  }
  if (typeof lesson === "object") {
    return String(lesson._id ?? lesson.id ?? "");
  }
  return String(lesson);
}

/**
 * Resolves a human-readable instructor name while ignoring raw MongoDB ObjectId strings.
 */
export function getInstructorLabel(instructor, fallback = null) {
  if (!instructor) {
    return fallback;
  }

  if (typeof instructor === "string") {
    const trimmed = instructor.trim();
    if (!trimmed || /^[a-f\d]{24}$/i.test(trimmed)) {
      return fallback;
    }
    return trimmed;
  }

  if (typeof instructor === "object") {
    return instructor.name || instructor.fullName || fallback;
  }

  return fallback;
}

/**
 * Formats numeric course price cleanly (e.g. "Free" or "$49"), or returns null if absent.
 */
export function formatPrice(price) {
  if (typeof price !== "number" || Number.isNaN(price)) {
    return null;
  }
  return price === 0 ? "Free" : `$${price}`;
}

/**
 * Formats duration in minutes to a concise string (e.g. "15 min" or "1h 20m").
 */
export function formatDurationMinutes(minutes) {
  if (typeof minutes !== "number" || Number.isNaN(minutes) || minutes <= 0) {
    return null;
  }

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

/**
 * Navigates to a hash route safely.
 */
export function navigateToHash(hash) {
  if (typeof window !== "undefined" && typeof hash === "string") {
    window.location.hash = hash;
  }
}
