
const Course = require("../models/Course");

// Create a course
const createCourse = async (req, res) => {
    try {
        const { title, description, price, thumbnail } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: "Title and description are required."
            });
        }

        const course = await Course.create({
            title: title.trim(),
            description,
            price: price ?? 0,
            thumbnail,
            instructor: req.user._id
        });

        res.status(201).json({
            success: true,
            message: "Course created successfully",
            course
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Get all published courses
const getAllCourses = async (req, res) => {
    try {
        const courses = await Course.find({ isPublished: true });

        res.status(200).json({
            success: true,
            count: courses.length,
            courses
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve courses."
        });
    }
};

// Get courses owned by the logged-in instructor
const getInstructorCourses = async (req, res) => {
    try {
        const courses = await Course.find({
            instructor: req.user._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: courses.length,
            courses
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve instructor courses."
        });
    }
};

// Get a single course
const getCourseById = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }

        // Published courses are publicly accessible.
        // Unpublished courses are visible only to their owning instructor.
        if (!course.isPublished) {
            const isOwner =
                req.user &&
                req.user.role === "instructor" &&
                course.instructor &&
                course.instructor.toString() === req.user._id.toString();

            if (!isOwner) {
                return res.status(404).json({
                    success: false,
                    message: "Course not found"
                });
            }
        }

        return res.status(200).json({
            success: true,
            course
        });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Invalid course ID."
        });
    }
};

// Update an owned course
const updateCourse = async (req, res) => {
    try {
        const { title, description, price, thumbnail, isPublished } = req.body;

        const updates = {};
        if (title !== undefined) updates.title = title.trim();
        if (description !== undefined) updates.description = description;
        if (price !== undefined) updates.price = price;
        if (thumbnail !== undefined) updates.thumbnail = thumbnail;
        if (isPublished !== undefined) updates.isPublished = isPublished;

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid course fields provided."
            });
        }

        const course = await Course.findOneAndUpdate(
            { _id: req.params.id, instructor: req.user._id },
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found or you do not own it."
            });
        }

        res.status(200).json({
            success: true,
            message: "Course updated successfully",
            course
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Delete an owned course
const deleteCourse = async (req, res) => {
    try {
        const course = await Course.findOneAndDelete({
            _id: req.params.id,
            instructor: req.user._id
        });

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found or you do not own it."
            });
        }

        res.status(200).json({
            success: true,
            message: "Course deleted successfully"
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid course ID."
        });
    }
};

module.exports = {
    createCourse,
    getAllCourses,
    getInstructorCourses,
    getCourseById,
    updateCourse,
    deleteCourse
};
