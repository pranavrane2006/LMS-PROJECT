import { get } from "./apiClient";

function assertId(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} is required.`);
  }
  return encodeURIComponent(value.trim());
}

/**
 * Fetches all published courses from GET /api/courses.
 * Filters by `isPublished === true` since the backend returns all courses.
 *
 * Expected response shape: { success, count, courses }
 * Course fields: _id, title, description, instructor, price, thumbnail, isPublished
 *
 * @param {RequestInit} [options] - Optional fetch options (e.g. AbortSignal)
 * @returns {Promise<Array<object>>}
 */
export async function getPublishedCourses(options = {}) {
  const data = await get("/courses", options);

  if (!Array.isArray(data?.courses)) {
    throw new Error("Invalid courses response received from server.");
  }

  return data.courses.filter((course) => Boolean(course?.isPublished));
}

/**
 * Fetches a single course by ID from GET /api/courses/:id.
 *
 * Expected response shape: { success, course }
 *
 * @param {string} courseId - MongoDB Course _id
 * @param {RequestInit} [options] - Optional fetch options
 * @returns {Promise<object>}
 */
export async function getCourseById(courseId, options = {}) {
  const encodedId = assertId(courseId, "Course ID");
  const data = await get(`/courses/${encodedId}`, options);

  if (!data?.course || typeof data.course !== "object") {
    throw new Error("Invalid course response received from server.");
  }

  return data.course;
}

/**
 * Fetches all lessons belonging to a course from GET /api/lessons/course/:courseId.
 *
 * Expected response shape: { success, count, lessons }
 * Lesson fields: _id, course, title, description, videoUrl, content, order, duration
 *
 * @param {string} courseId - MongoDB Course _id
 * @param {RequestInit} [options] - Optional fetch options
 * @returns {Promise<Array<object>>}
 */
export async function getLessonsByCourse(courseId, options = {}) {
  const encodedId = assertId(courseId, "Course ID");
  const data = await get(`/lessons/course/${encodedId}`, options);

  if (!Array.isArray(data?.lessons)) {
    throw new Error("Invalid lessons response received from server.");
  }

  return [...data.lessons].sort((a, b) => (a?.order ?? 0) - (b?.order ?? 0));
}

/**
 * Fetches a single lesson by ID from GET /api/lessons/:id.
 *
 * Expected response shape: { success, lesson }
 *
 * @param {string} lessonId - MongoDB Lesson _id
 * @param {RequestInit} [options] - Optional fetch options
 * @returns {Promise<object>}
 */
export async function getLessonById(lessonId, options = {}) {
  const encodedId = assertId(lessonId, "Lesson ID");
  const data = await get(`/lessons/${encodedId}`, options);

  if (!data?.lesson || typeof data.lesson !== "object") {
    throw new Error("Invalid lesson response received from server.");
  }

  return data.lesson;
}

const courseService = {
  getPublishedCourses,
  getCourseById,
  getLessonsByCourse,
  getLessonById,
};

export default courseService;
