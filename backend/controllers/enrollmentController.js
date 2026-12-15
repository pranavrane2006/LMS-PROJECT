
const mongoose = require("mongoose");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");
const LessonProgress = require("../models/LessonProgress");

const enrollStudent = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;
    const { courseId } = req.params;

    if (!studentId) {
      return res.status(401).json({
        success: false,
        message: "Please login first"
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(courseId) ||
      !mongoose.Types.ObjectId.isValid(studentId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID or course ID"
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    if (!course.isPublished) {
      return res.status(400).json({
        success: false,
        message: "This course is not available for enrollment"
      });
    }

    const existingEnrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId
    });

    if (existingEnrollment) {
      return res.status(409).json({
        success: false,
        message: "You are already enrolled in this course",
        enrollment: existingEnrollment
      });
    }

    const savedEnrollment = await Enrollment.create({
      student: studentId,
      course: courseId,
      status: "active",
      progress: 0,
      completedLessons: []
    });

    return res.status(201).json({
      success: true,
      message: "Successfully enrolled in course",
      enrollment: savedEnrollment
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You are already enrolled in this course"
      });
    }

    next(error);
  }
};

// Get all enrolled courses.
const getMyCourses = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;

    const enrollments = await Enrollment.find({
      student: studentId,
      status: { $in: ["active", "completed"] }
    })
      .populate("course")
      .sort({ enrolledAt: -1 });

    return res.status(200).json({
      success: true,
      count: enrollments.length,
      enrollments
    });
  } catch (error) {
    next(error);
  }
};

// Check enrollment status.
const checkEnrollmentStatus = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId
    }).select("status enrolledAt");

    const isEnrolled =
      enrollment &&
      ["active", "completed"].includes(enrollment.status);

    return res.status(200).json({
      success: true,
      enrolled: Boolean(isEnrolled),
      status: enrollment ? enrollment.status : null,
      enrollment
    });
  } catch (error) {
    next(error);
  }
};

// Access enrolled course.
const getEnrolledCourse = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: { $in: ["active", "completed"] }
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course"
      });
    }

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course access granted",
      course
    });
  } catch (error) {
    next(error);
  }
};

// Mark lesson completed and synchronize both progress records.
const completeLesson = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;
    const { courseId, lessonId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(courseId) ||
      !mongoose.Types.ObjectId.isValid(lessonId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID or lesson ID"
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: { $in: ["active", "completed"] }
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course"
      });
    }

    const lesson = await Lesson.findOne({
      _id: lessonId,
      course: courseId
    });

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found in this course"
      });
    }

    await LessonProgress.findOneAndUpdate(
      { studentId, courseId, lessonId },
      { $setOnInsert: { completedAt: new Date() } },
      { upsert: true, new: true, runValidators: true }
    );

    const lessons = await Lesson.find({
      course: courseId
    }).select("_id");

    const progressRecords = await LessonProgress.find({
      studentId,
      courseId,
      lessonId: { $in: lessons.map((item) => item._id) }
    }).distinct("lessonId");

    const validLessonIds = new Set(
      lessons.map((item) => item._id.toString())
    );

    const completedIds = new Set([
      ...enrollment.completedLessons.map((id) => id.toString()),
      ...progressRecords.map((id) => id.toString())
    ]);

    const filteredCompletedIds = new Set(
      [...completedIds].filter((id) => validLessonIds.has(id))
    );

    enrollment.completedLessons = [...filteredCompletedIds];

    enrollment.progress = lessons.length
      ? Math.round((filteredCompletedIds.size / lessons.length) * 100)
      : 0;

    enrollment.status =
      lessons.length > 0 && enrollment.progress === 100
        ? "completed"
        : "active";

    await enrollment.save();

    return res.status(200).json({
      success: true,
      message: "Lesson completed successfully",
      progress: enrollment.progress,
      completedLessons: filteredCompletedIds.size,
      totalLessons: lessons.length,
      status: enrollment.status
    });
  } catch (error) {
    next(error);
  }
};

// Get course progress.
const getCourseProgress = async (req, res, next) => {
  try {
    const studentId = req.user?._id || req.user?.id;
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
      status: { $in: ["active", "completed"] }
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course"
      });
    }

    const lessons = await Lesson.find({
      course: courseId
    })
      .select("_id title order duration")
      .sort({ order: 1 });

    const progressRecords = await LessonProgress.find({
      studentId,
      courseId,
      lessonId: { $in: lessons.map((item) => item._id) }
    }).distinct("lessonId");

    const validLessonIds = new Set(
      lessons.map((item) => item._id.toString())
    );

    const completedIds = new Set([
      ...enrollment.completedLessons.map((id) => id.toString()),
      ...progressRecords.map((id) => id.toString())
    ]);

    const filteredCompletedIds = new Set(
      [...completedIds].filter((id) => validLessonIds.has(id))
    );

    const totalLessons = lessons.length;
    const completedCount = filteredCompletedIds.size;

    const progress = totalLessons
      ? Math.round((completedCount / totalLessons) * 100)
      : 0;

    return res.status(200).json({
      success: true,
      courseId,
      progress,
      completedLessons: completedCount,
      remainingLessons: totalLessons - completedCount,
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
        completed: filteredCompletedIds.has(
          lesson._id.toString()
        )
      }))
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
  getCourseProgress
};
