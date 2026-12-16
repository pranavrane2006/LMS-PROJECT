
const express = require("express");
const router = express.Router();

const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");
const authMiddleware = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
    createCourse,
    getAllCourses,
    getInstructorCourses,
    getCourseById,
    updateCourse,
    deleteCourse
} = require("../controllers/courseController");

// Instructor route MUST be before /:id
router.get(
    "/instructor/my-courses",
    authMiddleware,
    allowRoles("instructor"),
    getInstructorCourses
);

// Public routes
router.get("/", getAllCourses);
router.get("/:id", optionalAuthMiddleware, getCourseById);

// Instructor-only routes
router.post("/", authMiddleware, allowRoles("instructor"), createCourse);
router.put("/:id", authMiddleware, allowRoles("instructor"), updateCourse);
router.delete("/:id", authMiddleware, allowRoles("instructor"), deleteCourse);

module.exports = router;
