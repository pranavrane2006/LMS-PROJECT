
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

// Temporary login for Enrollment API testing
const testLogin = (req, res) => {
  try {
    // Do not allow this test endpoint in production
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({
        success: false,
        message: "Test login is disabled in production",
      });
    }

    let studentId = req.body.studentId;

    // Generate a test student ID if none is provided
    if (!studentId) {
      studentId = new mongoose.Types.ObjectId().toString();
    }

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "JWT_SECRET is missing",
      });
    }

    const token = jwt.sign(
      { id: studentId },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      success: true,
      message: "Test token generated successfully",
      studentId,
      token,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = { testLogin };
