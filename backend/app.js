
const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Default route
app.get("/", (req, res) => {
    res.send("LMS Backend API is running!");
});

// Course routes
const courseRoutes = require("./routes/courseRoutes");
app.use("/api/courses", courseRoutes);

// Lesson routes
const lessonRoutes = require("./routes/lessonRoutes");
app.use("/api/lessons", lessonRoutes);

// Authentication routes
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// Enrollment routes
const enrollmentRoutes = require("./routes/enrollmentRoutes");
app.use("/api/enrollments", enrollmentRoutes);

// Global error handling
app.use((err, req, res, next) => {
    console.error(err);

    res.status(err.statusCode || 500).json({
        success: false,
        message: err.message || "Internal server error"
    });
});

module.exports = app;
