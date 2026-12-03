
const express = require("express");

const router = express.Router();

// Import authentication middleware
const { protect } = require("../middleware/authMiddleware");

// Import enrollment controller functions
const {
  enrollStudent,
  getMyCourses,
  checkEnrollmentStatus,
  getEnrolledCourse,
} = require("../controllers/enrollmentController");

// 1. Enroll student in a course
router.post("/:courseId", protect, enrollStudent);

// 2. Get all courses enrolled by logged-in student
router.get("/my-courses", protect, getMyCourses);

// 3. Check enrollment status of a course
router.get("/check/:courseId", protect, checkEnrollmentStatus);
// 4. Access course only if student is enrolled
router.get("/:courseId/access", protect, getEnrolledCourse);

module.exports = router;
