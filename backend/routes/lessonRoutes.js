
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
    createLesson,
    getLessonsByCourse,
    getLessonById,
    updateLesson,
    deleteLesson
} = require("../controllers/lessonController");

// Reading routes — public access with optional authentication
router.get("/course/:courseId", optionalAuthMiddleware, getLessonsByCourse);
router.get("/:id", optionalAuthMiddleware, getLessonById);

// Instructor-only routes
router.post("/", authMiddleware, allowRoles("instructor"), createLesson);
router.put("/:id", authMiddleware, allowRoles("instructor"), updateLesson);
router.delete("/:id", authMiddleware, allowRoles("instructor"), deleteLesson);

module.exports = router;
