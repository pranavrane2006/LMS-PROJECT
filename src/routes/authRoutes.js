
const express = require("express");
const router = express.Router();

const { testLogin } = require("../controllers/authController");

router.post("/test-login", testLogin);

module.exports = router;
