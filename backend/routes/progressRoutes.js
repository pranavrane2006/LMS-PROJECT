
const express = require("express");
const router = express.Router();

const progressController = require("../controllers/progressController");
const authMiddleware = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

router.use(authMiddleware);

// Track automatic video playback progress.
router.post(
  "/track",
  allowRoles("student"),
  progressController.trackLessonProgress
);

// Complete a lesson.
router.post(
  "/complete",
  allowRoles("student"),
  progressController.completeLesson
);

// Download course completion certificate.
router.get(
  "/certificate/:courseId",
  allowRoles("student"),
  progressController.getCertificate
);

// Get course progress.
router.get(
  "/:courseId",
  allowRoles("student"),
  progressController.getCourseProgress
);

module.exports = router;
