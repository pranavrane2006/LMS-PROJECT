
const express = require("express");
const router = express.Router();

const quizController = require("../controllers/quizController");
const authMiddleware = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

router.use(authMiddleware);

// Instructor creates quizzes.
router.post("/", allowRoles("instructor"), quizController.createQuiz);

// List quizzes belonging to a course.
router.get("/course/:courseId", quizController.getCourseQuizzes);

// Fetch an individual quiz.
router.get("/:id", quizController.getQuiz);

// Student submits quiz answers.
router.post("/:id/submit", allowRoles("student"), quizController.submitQuiz);

// Fetch quiz results.
router.get("/results/:quizId", quizController.getQuizResults);

module.exports = router;
