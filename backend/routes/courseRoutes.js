const express = require("express");
const router = express.Router();
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");
const authMiddleware = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
    createCourse,
    getAllCourses,
    getCourseById,
    updateCourse,
    deleteCourse
} = require("../controllers/courseController");

// Public routes
router.get("/", getAllCourses);
router.get("/:id", optionalAuthMiddleware, getCourseById);
// Instructor-only routes
router.post("/", authMiddleware, allowRoles("instructor"), createCourse);
router.put("/:id", authMiddleware, allowRoles("instructor"), updateCourse);
router.delete("/:id", authMiddleware, allowRoles("instructor"), deleteCourse);

module.exports = router;