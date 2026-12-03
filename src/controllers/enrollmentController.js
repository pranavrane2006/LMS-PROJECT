
const mongoose = require("mongoose");

const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");

// 1. Enroll student in a course
const enrollStudent = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;
    const { courseId } = req.params;

    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "Please login first",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }
    if (course.status !== "published") {
  return res.status(400).json({
    success: false,
    message: "This course is not available for enrollment",
  });
}

    const existingEnrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
    });

    if (existingEnrollment) {
      return res.status(409).json({
        success: false,
        message: "You are already enrolled in this course",
      });
    }

    const enrollment = await Enrollment.create({
      student: studentId,
      course: courseId,
    });

    return res.status(201).json({
      success: true,
      message: "Successfully enrolled in course",
      enrollment,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You are already enrolled in this course",
      });
    }

    next(error);
  }
};


// 2. Fetch all enrolled courses of logged-in student
const getMyCourses = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;

    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "Please login first",
      });
    }

    const enrollments = await Enrollment.find({
      student: studentId,
      status: "active",
    })
      .populate("course")
      .sort({ enrolledAt: -1 });

    return res.status(200).json({
      success: true,
      count: enrollments.length,
      enrollments,
    });
  } catch (error) {
  console.error("GET MY COURSES ERROR:", error);
  next(error);
}
};


// 3. Check enrollment status
const checkEnrollmentStatus = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;
    const { courseId } = req.params;

    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "Please login first",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
    }).select("status enrolledAt");

    return res.status(200).json({
      success: true,
      enrolled: enrollment?.status === "active",
      status: enrollment ? enrollment.status : null,
      enrollment,
    });
  } catch (error) {
    next(error);
  }
};

// 4. Access course only if student is actively enrolled
const getEnrolledCourse = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: "active",
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course",
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course access granted",
      course,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  enrollStudent,
  getMyCourses,
  checkEnrollmentStatus,
  getEnrolledCourse,
};
