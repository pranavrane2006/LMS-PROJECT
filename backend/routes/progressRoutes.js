const express = require("express");
const router = express.Router();

const progressController = require("../controllers/progressController");
const authMiddleware = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

router.use(authMiddleware);

router.post("/complete", allowRoles("student"), progressController.completeLesson);

router.get("/certificate/:courseId", allowRoles("student"), progressController.getCertificate);

router.get("/:courseId", allowRoles("student"), progressController.getCourseProgress);

module.exports = router;