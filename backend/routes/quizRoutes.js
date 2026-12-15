const express = require("express");
const router = express.Router();
const quizController = require("../controllers/quizController");
const authMiddleware = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

router.use(authMiddleware);
router.post("/", allowRoles("instructor"), quizController.createQuiz);
router.get("/:id", quizController.getQuiz);
router.post("/:id/submit", allowRoles("student"), quizController.submitQuiz);
router.get("/results/:quizId", quizController.getQuizResults);

module.exports = router;
