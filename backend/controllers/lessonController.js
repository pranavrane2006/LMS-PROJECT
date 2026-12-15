
const Lesson = require("../models/Lesson");
const Course = require("../models/Course");

// Create a lesson in an owned course
const createLesson = async (req, res) => {
    try {
        const {
            course,
            title,
            description,
            videoUrl,
            content,
            order,
            duration
        } = req.body;

        if (!course || !title || order === undefined) {
            return res.status(400).json({
                success: false,
                message: "Course, title and order are required."
            });
        }

        const existingCourse = await Course.findOne({
            _id: course,
            instructor: req.user._id
        });

        if (!existingCourse) {
            return res.status(404).json({
                success: false,
                message: "Course not found or you do not own it."
            });
        }

        const lesson = await Lesson.create({
            course,
            title,
            description,
            videoUrl,
            content,
            order,
            duration
        });

        return res.status(201).json({
            success: true,
            message: "Lesson created successfully",
            lesson
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Get all lessons of a course
const getLessonsByCourse = async (req, res) => {
    try {
        const course = await Course.findById(req.params.courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found or not available."
            });
        }

        if (!course.isPublished) {
            const isOwner =
                req.user &&
                req.user.role === "instructor" &&
                course.instructor &&
                course.instructor.toString() === req.user._id.toString();

            if (!isOwner) {
                return res.status(404).json({
                    success: false,
                    message: "Course not found or not available."
                });
            }
        }

        const lessons = await Lesson.find({
            course: course._id
        }).sort({ order: 1 });

        return res.status(200).json({
            success: true,
            count: lessons.length,
            lessons
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Invalid course ID."
        });
    }
};

// Get a single lesson
const getLessonById = async (req, res) => {
    try {
        const lesson = await Lesson.findById(req.params.id);

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found."
            });
        }

        const course = await Course.findById(lesson.course);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found or not available."
            });
        }

        if (!course.isPublished) {
            const isOwner =
                req.user &&
                req.user.role === "instructor" &&
                course.instructor &&
                course.instructor.toString() === req.user._id.toString();

            if (!isOwner) {
                return res.status(404).json({
                    success: false,
                    message: "Lesson not found or not available."
                });
            }
        }

        return res.status(200).json({
            success: true,
            lesson
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Invalid lesson ID."
        });
    }
};

// Update a lesson in an owned course
const updateLesson = async (req, res) => {
    try {
        const lesson = await Lesson.findById(req.params.id);

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found"
            });
        }

        const course = await Course.findOne({
            _id: lesson.course,
            instructor: req.user._id
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found or you do not own its course."
            });
        }

        const {
            title,
            description,
            videoUrl,
            content,
            order,
            duration
        } = req.body;

        const updates = {};

        if (title !== undefined) updates.title = title;
        if (description !== undefined) updates.description = description;
        if (videoUrl !== undefined) updates.videoUrl = videoUrl;
        if (content !== undefined) updates.content = content;
        if (order !== undefined) updates.order = order;
        if (duration !== undefined) updates.duration = duration;

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid lesson fields provided."
            });
        }

        Object.assign(lesson, updates);
        await lesson.save();

        return res.status(200).json({
            success: true,
            message: "Lesson updated successfully",
            lesson
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Delete a lesson in an owned course
const deleteLesson = async (req, res) => {
    try {
        const lesson = await Lesson.findById(req.params.id);

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found"
            });
        }

        const course = await Course.findOne({
            _id: lesson.course,
            instructor: req.user._id
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found or you do not own its course."
            });
        }

        await lesson.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Lesson deleted successfully"
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Unable to delete lesson."
        });
    }
};

module.exports = {
    createLesson,
    getLessonsByCourse,
    getLessonById,
    updateLesson,
    deleteLesson
};
