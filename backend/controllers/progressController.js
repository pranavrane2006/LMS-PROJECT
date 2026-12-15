
const mongoose = require("mongoose");
const Lesson = require("../models/Lesson");
const Course = require("../models/Course");
const LessonProgress = require("../models/LessonProgress");
const Enrollment = require("../models/Enrollment");

function validObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

async function findCourseLessons(courseId) {
  return Lesson.find({ course: courseId })
    .select("_id title order duration")
    .sort({ order: 1 });
}

async function getCompletedLessonIds(studentId, courseId, lessons) {
  const validLessonIds = new Set(
    lessons.map((lesson) => lesson._id.toString())
  );

  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    status: { $in: ["active", "completed"] }
  }).select("completedLessons");

  const progressRecords = await LessonProgress.find({
    studentId,
    courseId,
    lessonId: { $in: lessons.map((lesson) => lesson._id) }
  }).distinct("lessonId");

  const completedIds = new Set([
    ...(enrollment?.completedLessons || []).map((id) => id.toString()),
    ...progressRecords.map((id) => id.toString())
  ]);

  return new Set(
    [...completedIds].filter((id) => validLessonIds.has(id))
  );
}

// 1. Mark lesson completed.
exports.completeLesson = async (req, res) => {
  try {
    const { courseId, lessonId } = req.body;
    const studentId = req.user._id;

    if (!validObjectId(courseId) || !validObjectId(lessonId)) {
      return res.status(400).json({
        success: false,
        message: "Valid courseId and lessonId are required."
      });
    }

    const lesson = await Lesson.findOne({
      _id: lessonId,
      course: courseId
    });

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found in this course."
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
        message: "You are not enrolled in this course."
      });
    }

    await LessonProgress.findOneAndUpdate(
      { studentId, courseId, lessonId },
      { $setOnInsert: { completedAt: new Date() } },
      { upsert: true, new: true, runValidators: true }
    );

    const lessons = await findCourseLessons(courseId);

    const completedIds = await getCompletedLessonIds(
      studentId,
      courseId,
      lessons
    );

    enrollment.completedLessons = [...completedIds];

    enrollment.progress = lessons.length
      ? Math.round((completedIds.size / lessons.length) * 100)
      : 0;

    enrollment.status =
      lessons.length > 0 && enrollment.progress === 100
        ? "completed"
        : "active";

    await enrollment.save();

    return res.status(200).json({
      success: true,
      message: "Lesson completed successfully.",
      progress: enrollment.progress,
      completedLessons: completedIds.size,
      totalLessons: lessons.length,
      status: enrollment.status
    });
  } catch (error) {
    console.error("COMPLETE LESSON ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not update lesson progress."
    });
  }
};

// 2. Get course progress.
exports.getCourseProgress = async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.user._id;

    if (!validObjectId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid courseId."
      });
    }

    const course = await Course.findById(courseId).select("_id");

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found."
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
        message: "You are not enrolled in this course."
      });
    }

    const lessons = await findCourseLessons(courseId);

    const completedIds = await getCompletedLessonIds(
      studentId,
      courseId,
      lessons
    );

    const totalLessons = lessons.length;
    const completedLessons = completedIds.size;

    const percentage = totalLessons
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

    return res.status(200).json({
      success: true,
      courseId,
      totalLessons,
      completedLessons,
      remainingLessons: totalLessons - completedLessons,
      percentage,
      isCompleted: totalLessons > 0 && percentage === 100,
      lessons: lessons.map((lesson) => ({
        _id: lesson._id,
        title: lesson.title,
        order: lesson.order,
        duration: lesson.duration,
        completed: completedIds.has(lesson._id.toString())
      }))
    });
  } catch (error) {
    console.error("COURSE PROGRESS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not calculate course progress."
    });
  }
};

// 3. Generate certificate.
exports.getCertificate = async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.user._id;

    if (!validObjectId(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid courseId."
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
        message: "Enrollment not found."
      });
    }

    const course = await Course.findById(courseId).select(
      "_id title name"
    );

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found."
      });
    }

    const lessons = await findCourseLessons(courseId);

    const completedIds = await getCompletedLessonIds(
      studentId,
      courseId,
      lessons
    );

    const totalLessons = lessons.length;
    const completedCount = completedIds.size;

    if (
      totalLessons === 0 ||
      completedCount !== totalLessons
    ) {
      return res.status(403).json({
        success: false,
        message: "Certificate is available only after completing 100% of the course.",
        totalLessons,
        completedLessons: completedCount
      });
    }

    enrollment.completedLessons = [...completedIds];
    enrollment.progress = 100;
    enrollment.status = "completed";
    await enrollment.save();

    const { generateCertificate } = require("../utils/generateCertificate");

    const pdf = generateCertificate({
      studentName: req.user.name,
      courseName: course.title || course.name || "Course",
      courseId: course._id.toString(),
      studentId: studentId.toString()
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="course-certificate.pdf"'
    );

    return pdf.pipe(res);
  } catch (error) {
    console.error("CERTIFICATE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not generate certificate."
    });
  }
};
