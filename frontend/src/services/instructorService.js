import { get, request } from "./apiClient";
import { getCourseById, getLessonById, getLessonsByCourse } from "./courseService";

export { getCourseById, getLessonById, getLessonsByCourse };

function send(method, endpoint, body) {
  return request(endpoint, {
    method,
    ...(body && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
}

const id = (value) => encodeURIComponent(value);

/**
 * Fetches courses using the authenticated instructor's JWT token.
 * The backend controls which courses the instructor can access.
 */
export async function getAllCourses(options) {
  const data = await get("/courses/instructor/my-courses", options);

  if (!Array.isArray(data?.courses)) {
    throw new Error("Invalid instructor courses response received from server.");
  }

  return data.courses;
}

/** POST ignores isPublished, so publishing needs a follow-up PUT. */
export async function createCourse({ isPublished, ...fields }) {
  const { course } = await send("POST", "/courses", fields);
  if (!isPublished) return { course };
  try {
    return { course: (await updateCourse(course._id, { isPublished: true })) };
  } catch (error) {
    // The course exists; report this instead of inviting a duplicate submit.
    return { course, publishError: error.message };
  }
}

export async function updateCourse(courseId, fields) {
  return (await send("PUT", `/courses/${id(courseId)}`, fields)).course;
}

/** The backend does not cascade, so lessons are removed before the course. */
export async function deleteCourseWithLessons(courseId) {
  const lessons = await getLessonsByCourse(courseId);
  for (const lesson of lessons) {
    await deleteLesson(lesson._id);
  }
  await send("DELETE", `/courses/${id(courseId)}`);
}

export async function createLesson(fields) {
  return (await send("POST", "/lessons", fields)).lesson;
}

export async function updateLesson(lessonId, fields) {
  return (await send("PUT", `/lessons/${id(lessonId)}`, fields)).lesson;
}

export async function deleteLesson(lessonId) {
  await send("DELETE", `/lessons/${id(lessonId)}`);
}

/** Saves a new curriculum order, writing only lessons whose number changed. */
export async function saveLessonOrder(orderedLessons) {
  for (const [index, lesson] of orderedLessons.entries()) {
    if (lesson.order !== index + 1) {
      await updateLesson(lesson._id, { order: index + 1 });
    }
  }
}
