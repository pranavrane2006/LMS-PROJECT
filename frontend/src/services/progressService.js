
import { request } from "./apiClient";

export async function trackLessonProgress(
  courseId,
  lessonId,
  watchedSeconds,
  durationSeconds
) {
  if (!courseId || !lessonId) {
    throw new Error("Course ID and lesson ID are required.");
  }

  return request("/progress/track", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      courseId,
      lessonId,
      watchedSeconds,
      durationSeconds,
    }),
  });
}

export async function completeLesson(courseId, lessonId) {
  if (!courseId || !lessonId) {
    throw new Error("Course ID and lesson ID are required.");
  }

  return request("/progress/complete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      courseId,
      lessonId,
    }),
  });
}

export async function getCourseProgress(courseId) {
  if (!courseId) {
    throw new Error("Course ID is required.");
  }

  return request(`/progress/${encodeURIComponent(courseId)}`);
}
