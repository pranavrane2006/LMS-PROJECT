
const mongoose = require("mongoose");

const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");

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


// 5. Mark a lesson as completed and update course progress
const completeLesson = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;
    const { courseId, lessonId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId) ||
        !mongoose.Types.ObjectId.isValid(lessonId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID or lesson ID",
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
        message: "You are not actively enrolled in this course",
      });
    }

    const lesson = await Lesson.findOne({
      _id: lessonId,
      course: courseId,
      isPublished: true,
    });

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Published lesson not found in this course",
      });
    }

    const totalLessons = await Lesson.countDocuments({
      course: courseId,
      isPublished: true,
    });

    if (totalLessons === 0) {
      return res.status(400).json({
        success: false,
        message: "No published lessons found in this course",
      });
    }

    const alreadyCompleted = enrollment.completedLessons.some(
      (id) => id.toString() === lessonId
    );

    if (!alreadyCompleted) {
      enrollment.completedLessons.push(lessonId);
    }

    const completedCount = enrollment.completedLessons.length;

    enrollment.progress = Math.round(
      (completedCount / totalLessons) * 100
    );

    if (completedCount === totalLessons) {
      enrollment.status = "completed";
    }

    await enrollment.save();

    return res.status(200).json({
      success: true,
      message: alreadyCompleted
        ? "Lesson was already completed"
        : "Lesson completed successfully",
      progress: enrollment.progress,
      completedLessons: completedCount,
      totalLessons,
      status: enrollment.status,
    });
  } catch (error) {
    next(error);
  }
};

// 6. Get course progress of logged-in student
const getCourseProgress = async (req, res, next) => {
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
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course",
      });
    }

    const lessons = await Lesson.find({
      course: courseId,
      isPublished: true,
    })
      .select("_id title order duration")
      .sort({ order: 1 });

    const completedIds = new Set(
      enrollment.completedLessons.map((id) => id.toString())
    );

    const completedCount = lessons.filter((lesson) =>
      completedIds.has(lesson._id.toString())
    ).length;

    const totalLessons = lessons.length;
    const remainingLessons = totalLessons - completedCount;

    const progress =
      totalLessons === 0
        ? 0
        : Math.round((completedCount / totalLessons) * 100);

    return res.status(200).json({
      success: true,
      courseId,
      progress,
      completedLessons: completedCount,
      remainingLessons,
      totalLessons,
      status:
        totalLessons > 0 && completedCount === totalLessons
          ? "completed"
          : "active",
      lessons: lessons.map((lesson) => ({
        _id: lesson._id,
        title: lesson.title,
        order: lesson.order,
        duration: lesson.duration,
        completed: completedIds.has(lesson._id.toString()),
      })),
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
  completeLesson,
  getCourseProgress,
};
