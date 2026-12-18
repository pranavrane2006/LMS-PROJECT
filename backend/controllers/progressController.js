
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
    lessonId: { $in: lessons.map((lesson) => lesson._id) },
    completedAt: { $ne: null }
  }).distinct("lessonId");

  const completedIds = new Set([
    ...(enrollment?.completedLessons || []).map((id) => id.toString()),
    ...progressRecords.map((id) => id.toString())
  ]);

  return new Set(
    [...completedIds].filter((id) => validLessonIds.has(id))
  );
}

async function updateEnrollmentProgress(studentId, courseId, lessons) {
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    status: { $in: ["active", "completed"] }
  });

  if (!enrollment) return null;

  const completedIds = await getCompletedLessonIds(
    studentId,
    courseId,
    lessons
  );

  const records = await LessonProgress.find({
    studentId,
    courseId,
    lessonId: { $in: lessons.map((lesson) => lesson._id) }
  });

  const recordMap = new Map(
    records.map((record) => [record.lessonId.toString(), record])
  );

  let totalSeconds = 0;
  let watchedSeconds = 0;

  for (const lesson of lessons) {
    const record = recordMap.get(lesson._id.toString());

    const duration = record?.durationSeconds > 0
      ? record.durationSeconds
      : Number(lesson.duration || 0) * 60;

    if (duration > 0) {
      totalSeconds += duration;
      watchedSeconds += Math.min(
        record?.watchedSeconds || 0,
        duration
      );
    } else if (completedIds.has(lesson._id.toString())) {
      // Preserve completion for older lessons without duration data.
      totalSeconds += 1;
      watchedSeconds += 1;
    }
  }

  const percentage = totalSeconds > 0
    ? Math.min(100, Math.round((watchedSeconds / totalSeconds) * 100))
    : 0;

  enrollment.progress = percentage;
  enrollment.completedLessons = [...completedIds];

  enrollment.status =
    lessons.length > 0 && completedIds.size === lessons.length
      ? "completed"
      : "active";

  await enrollment.save();

  return enrollment;
}

// 1. Automatically save video playback progress.
exports.trackLessonProgress = async (req, res) => {
  try {
    const {
      courseId,
      lessonId,
      watchedSeconds,
      durationSeconds
    } = req.body;

    const studentId = req.user._id;

    if (
      !validObjectId(courseId) ||
      !validObjectId(lessonId) ||
      !Number.isFinite(watchedSeconds) ||
      !Number.isFinite(durationSeconds) ||
      watchedSeconds < 0 ||
      durationSeconds <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid video progress data."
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

    const safeDuration = durationSeconds;
    const safeWatched = Math.min(watchedSeconds, safeDuration);

    const progress = await LessonProgress.findOneAndUpdate(
      { studentId, courseId, lessonId },
      {
        $max: { watchedSeconds: safeWatched },
        $set: { durationSeconds: safeDuration }
      },
      { upsert: true, new: true, runValidators: true }
    );

    const completed =
      progress.watchedSeconds >= progress.durationSeconds * 0.98;

    if (completed && !progress.completedAt) {
      progress.completedAt = new Date();
      await progress.save();
    }

    const lessons = await findCourseLessons(courseId);

    const updatedEnrollment = await updateEnrollmentProgress(
      studentId,
      courseId,
      lessons
    );

    return res.status(200).json({
      success: true,
      watchedSeconds: progress.watchedSeconds,
      durationSeconds: progress.durationSeconds,
      lessonPercentage: Math.min(
        100,
        Math.round(
          (progress.watchedSeconds / progress.durationSeconds) * 100
        )
      ),
      coursePercentage: updatedEnrollment?.progress || 0,
      completed
    });
  } catch (error) {
    console.error("TRACK LESSON PROGRESS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not save video progress."
    });
  }
};

// 2. Complete a lesson only after sufficient video playback.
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

    const progress = await LessonProgress.findOne({
      studentId,
      courseId,
      lessonId
    });

    if (
      !progress ||
      !progress.durationSeconds ||
      progress.watchedSeconds < progress.durationSeconds * 0.98
    ) {
      return res.status(400).json({
        success: false,
        message: "Watch at least 98% of the video before completing this lesson."
      });
    }

    if (!progress.completedAt) {
      progress.completedAt = new Date();
      await progress.save();
    }

    const lessons = await findCourseLessons(courseId);

    const enrollment = await updateEnrollmentProgress(
      studentId,
      courseId,
      lessons
    );

    return res.status(200).json({
      success: true,
      message: "Lesson completed successfully.",
      progress: enrollment?.progress || 0
    });
  } catch (error) {
    console.error("COMPLETE LESSON ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not update lesson progress."
    });
  }
};

// 3. Get course progress.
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

    const records = await LessonProgress.find({
      studentId,
      courseId,
      lessonId: { $in: lessons.map((lesson) => lesson._id) }
    });

    const recordMap = new Map(
      records.map((record) => [record.lessonId.toString(), record])
    );

    let totalSeconds = 0;
    let watchedSeconds = 0;

    const lessonDetails = lessons.map((lesson) => {
      const record = recordMap.get(lesson._id.toString());

      const durationSeconds = record?.durationSeconds > 0
        ? record.durationSeconds
        : Number(lesson.duration || 0) * 60;

      const watched = Math.min(
        record?.watchedSeconds || 0,
        durationSeconds
      );

      if (durationSeconds > 0) {
        totalSeconds += durationSeconds;
        watchedSeconds += watched;
      } else if (completedIds.has(lesson._id.toString())) {
        totalSeconds += 1;
        watchedSeconds += 1;
      }

      return {
        _id: lesson._id,
        title: lesson.title,
        order: lesson.order,
        duration: lesson.duration,
        watchedSeconds: watched,
        durationSeconds,
        lessonPercentage: durationSeconds > 0
          ? Math.round((watched / durationSeconds) * 100)
          : completedIds.has(lesson._id.toString()) ? 100 : 0,
        completed: completedIds.has(lesson._id.toString())
      };
    });

    const percentage = totalSeconds > 0
      ? Math.min(100, Math.round((watchedSeconds / totalSeconds) * 100))
      : 0;

    const totalLessons = lessons.length;
    const completedLessons = completedIds.size;

    return res.status(200).json({
      success: true,
      courseId,
      totalLessons,
      completedLessons,
      remainingLessons: totalLessons - completedLessons,
      percentage,
      watchedSeconds,
      durationSeconds: totalSeconds,
      isCompleted: totalLessons > 0 && completedLessons === totalLessons,
      lessons: lessonDetails
    });
  } catch (error) {
    console.error("COURSE PROGRESS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Could not calculate course progress."
    });
  }
};

// 4. Generate certificate.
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
