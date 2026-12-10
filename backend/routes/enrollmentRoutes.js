
const express = require("express");

const router = express.Router();

// Import authentication middleware
const authMiddleware = require("../middleware/authMiddleware");

// Import enrollment controller functions
const {
  enrollStudent,
  getMyCourses,
  checkEnrollmentStatus,
  getEnrolledCourse,
  completeLesson,
  getCourseProgress,
} = require("../controllers/enrollmentController");

// 1. Enroll student in a course
router.post("/:courseId", authMiddleware, enrollStudent);

// 2. Get all enrolled courses
router.get("/my-courses", authMiddleware, getMyCourses);

// 3. Check enrollment status
router.get("/check/:courseId", authMiddleware, checkEnrollmentStatus);

// 4. Access enrolled course
router.get("/:courseId/access", authMiddleware, getEnrolledCourse);

// 5. Get course progress
router.get("/:courseId/progress", authMiddleware, getCourseProgress);

// 6. Complete a lesson
router.post(
  "/:courseId/lessons/:lessonId/complete",
  authMiddleware,
  completeLesson
);

module.exports = router;
