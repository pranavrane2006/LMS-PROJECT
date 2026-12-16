const mongoose = require("mongoose");
const Lesson = require("../models/Lesson");
const Course = require("../models/Course");
const LessonProgress = require("../models/LessonProgress");

function validObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// This supports common schemas where Lesson stores its parent as courseId or course.
// Confirm your team's actual Lesson field before integration.
async function findCourseLessons(courseId) {
  return Lesson.find({
    $or: [{ courseId }, { course: courseId }]
  }).select("_id");
}

exports.completeLesson = async (req, res) => {
  try {
    const { courseId, lessonId } = req.body;
    if (!validObjectId(courseId) || !validObjectId(lessonId)) {
      return res.status(400).json({ success: false, message: "Valid courseId and lessonId are required." });
    }

    const course = await Course.findById(courseId).select("_id");
    if (!course) return res.status(404).json({ success: false, message: "Course not found." });

    const lesson = await Lesson.findOne({
      _id: lessonId,
      $or: [{ courseId }, { course: courseId }]
    }).select("_id");

    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found in this course." });
    }

    const progress = await LessonProgress.findOneAndUpdate(
      { studentId: req.user._id, courseId, lessonId },
      { $setOnInsert: { completedAt: new Date() } },
      { new: true, upsert: true, runValidators: true }
    );

    return res.json({ success: true, message: "Lesson marked as completed.", progress });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not update lesson progress.", error: error.message });
  }
};

exports.getCourseProgress = async (req, res) => {
  try {
    const { courseId } = req.params;
    if (!validObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid courseId." });
    }

    const course = await Course.findById(courseId).select("_id");
    if (!course) return res.status(404).json({ success: false, message: "Course not found." });

    const lessons = await findCourseLessons(courseId);
    const completed = await LessonProgress.find({
      studentId: req.user._id,
      courseId,
      lessonId: { $in: lessons.map((lesson) => lesson._id) }
    }).distinct("lessonId");

    const totalLessons = lessons.length;
    const completedLessons = completed.length;
    const percentage = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

    return res.json({
      success: true,
      courseId,
      totalLessons,
      completedLessons,
      remainingLessons: Math.max(totalLessons - completedLessons, 0),
      percentage,
      isCompleted: totalLessons > 0 && percentage === 100
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not calculate course progress.", error: error.message });
  }
};

exports.getCertificate = async (req, res) => {
  try {
    const { courseId } = req.params;
    if (!validObjectId(courseId)) {
      return res.status(400).json({ success: false, message: "Invalid courseId." });
    }

    const course = await Course.findById(courseId).select("_id title name");
    if (!course) return res.status(404).json({ success: false, message: "Course not found." });

    const lessons = await findCourseLessons(courseId);
    const completedCount = await LessonProgress.countDocuments({
      studentId: req.user._id,
      courseId,
      lessonId: { $in: lessons.map((lesson) => lesson._id) }
    });

    if (lessons.length === 0 || completedCount < lessons.length) {
      return res.status(403).json({
        success: false,
        message: "Certificate is available only after completing 100% of the course.",
        totalLessons: lessons.length,
        completedLessons: completedCount
      });
    }

    const { generateCertificate } = require("../utils/generateCertificate");
    const pdf = await generateCertificate({
      studentName: req.user.name,
      courseName: course.title || course.name || "Course",
      courseId: course._id.toString(),
      studentId: req.user._id.toString()
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="course-certificate.pdf"');
    return pdf.pipe(res);
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not generate certificate.", error: error.message });
  }
};
