const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
function validObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function publicQuiz(quiz) {
  const data = quiz.toObject();
  data.questions = data.questions.map((question) => ({
    _id: question._id,
    question: question.question,
    options: question.options.map((option) => ({ _id: option._id, text: option.text }))
  }));
  return data;
}

exports.createQuiz = async (req, res) => {
  try {
    const { title, courseId, lessonId, questions, passPercentage } = req.body;
    const course = await Course.findOne({
  _id: courseId,
  instructor: req.user._id
});

if (!course) {
  return res.status(403).json({
    success: false,
    message: "You can only create quizzes for your own courses."
  });
}
    if (!title || !validObjectId(courseId) || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, message: "title, valid courseId and questions are required." });
    }

    for (const question of questions) {
      if (!question.question || !Array.isArray(question.options) || question.options.length < 2) {
        return res.status(400).json({ success: false, message: "Each question needs text and at least two options." });
      }
      const correctCount = question.options.filter((option) => option.isCorrect === true).length;
      if (correctCount !== 1) {
        return res.status(400).json({ success: false, message: "Each question must have exactly one correct option." });
      }
    }

    const quiz = await Quiz.create({
      title,
      courseId,
      lessonId: lessonId || null,
      createdBy: req.user._id,
      questions,
      passPercentage: passPercentage === undefined ? 40 : passPercentage
    });

    return res.status(201).json({ success: true, message: "Quiz created.", quiz: publicQuiz(quiz) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not create quiz.", error: error.message });
  }
};

exports.getQuiz = async (req, res) => {
  try {
    if (!validObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid quiz ID." });

    // Explicitly exclude answer flags so students cannot inspect correct answers.
    const quiz = await Quiz.findById(req.params.id).select("-questions.options.isCorrect");
    if (!quiz) return res.status(404).json({ success: false, message: "Quiz not found." });

    return res.json({ success: true, quiz: publicQuiz(quiz) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not fetch quiz.", error: error.message });
  }
};

exports.submitQuiz = async (req, res) => {
  try {
    const { answers } = req.body;
    if (!validObjectId(req.params.id) || !Array.isArray(answers)) {
      return res.status(400).json({ success: false, message: "Valid quiz ID and answers array are required." });
    }

    const quiz = await Quiz.findById(req.params.id).select("+questions.options.isCorrect");
    const quizDetails = await Quiz.findById(req.params.id).select("courseId");

if (!quizDetails) {
  return res.status(404).json({
    success: false,
    message: "Quiz not found."
  });
}

const enrollment = await Enrollment.findOne({
  student: req.user._id,
  course: quizDetails.courseId,
  status: { $in: ["active", "completed"] }
});

if (!enrollment) {
  return res.status(403).json({
    success: false,
    message: "You must be enrolled in this course to submit the quiz."
  });
}
    if (!quiz) return res.status(404).json({ success: false, message: "Quiz not found." });

    const submitted = new Map();
    for (const answer of answers) {
      if (answer.questionId && answer.selectedOptionId) {
        submitted.set(String(answer.questionId), String(answer.selectedOptionId));
      }
    }

    let score = 0;
    const resultAnswers = quiz.questions.map((question) => {
      const selectedId = submitted.get(String(question._id));
      const selectedOption = question.options.find((option) => String(option._id) === selectedId);
      const correctOption = question.options.find((option) => option.isCorrect === true);
      const isCorrect = Boolean(selectedOption && correctOption && String(selectedOption._id) === String(correctOption._id));
      if (isCorrect) score += 1;

      return {
        questionId: question._id,
        selectedOptionId: selectedOption ? selectedOption._id : null,
        isCorrect
      };
    });

    const totalQuestions = quiz.questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);
    const passed = percentage >= quiz.passPercentage;

    const result = await QuizResult.create({
      studentId: req.user._id,
      quizId: quiz._id,
      courseId: quiz.courseId,
      score,
      totalQuestions,
      percentage,
      passed,
      answers: resultAnswers
    });

    return res.status(201).json({
      success: true,
      message: "Quiz submitted.",
      result: {
        id: result._id,
        score,
        totalQuestions,
        percentage,
        passed,
        passPercentage: quiz.passPercentage
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not submit quiz.", error: error.message });
  }
};

exports.getQuizResults = async (req, res) => {
  try {
    if (!validObjectId(req.params.quizId)) return res.status(400).json({ success: false, message: "Invalid quiz ID." });

    const quiz = await Quiz.findById(req.params.quizId);

if (!quiz) {
  return res.status(404).json({
    success: false,
    message: "Quiz not found."
  });
}

if (
  req.user.role === "instructor" &&
  quiz.createdBy.toString() !== req.user._id.toString()
) {
  return res.status(403).json({
    success: false,
    message: "You can only view results for quizzes you created."
  });
}

const filter = { quizId: req.params.quizId };

if (req.user.role === "student") {
  filter.studentId = req.user._id;
}

    const results = await QuizResult.find(filter)
      .populate("studentId", "name email")
      .sort({ submittedAt: -1 });

    return res.json({ success: true, count: results.length, results });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not fetch quiz results.", error: error.message });
  }
};
