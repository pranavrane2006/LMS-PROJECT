const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors({
    origin: [
        "https://lms-project-1-gw34.onrender.com",
        "http://localhost:5173"
    ]
}));
app.use(express.json());

// Default route
app.get("/", (req, res) => {
    res.send("LMS Backend API is running!");
});

// API routes
app.use("/api/courses", require("./routes/courseRoutes"));
app.use("/api/lessons", require("./routes/lessonRoutes"));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/enrollments", require("./routes/enrollmentRoutes"));
app.use("/api/progress", require("./routes/progressRoutes"));
app.use("/api/quizzes", require("./routes/quizRoutes"));

// Global error handler — keep this last
app.use((err, req, res, next) => {
    console.error(err);

    res.status(err.statusCode || 500).json({
        success: false,
        message: err.message || "Internal server error"
    });
});

module.exports = app;