const express = require("express");
const router = express.Router();

const {
  testLogin,
  registerUser,
  loginUser,
} = require("../controllers/authController");

// Temporary testing route
router.post("/test-login", testLogin);

// Real authentication routes
router.post("/register", registerUser);
router.post("/login", loginUser);

module.exports = router;