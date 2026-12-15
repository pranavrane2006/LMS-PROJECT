const mongoose = require("mongoose");

const quizResultSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    score: { type: Number, required: true, min: 0 },
    totalQuestions: { type: Number, required: true, min: 1 },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    passed: { type: Boolean, required: true },
    answers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
        selectedOptionId: { type: mongoose.Schema.Types.ObjectId, default: null },
        isCorrect: { type: Boolean, required: true }
      }
    ],
    submittedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.QuizResult || mongoose.model("QuizResult", quizResultSchema);
