import { request, get } from "./apiClient";

export async function enrollInCourse(courseId) {
  if (!courseId) {
    throw new Error("Course ID is required.");
  }

  return request(`/enrollments/${encodeURIComponent(courseId)}`, {
    method: "POST",
  });
}

export async function getMyEnrolledCourses() {
  return get("/enrollments/my-courses");
}

export async function getEnrollmentStatus(courseId) {
  if (!courseId) {
    throw new Error("Course ID is required.");
  }

  return get(`/enrollments/check/${encodeURIComponent(courseId)}`);
}