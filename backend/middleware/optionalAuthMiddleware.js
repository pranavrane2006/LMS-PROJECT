const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function optionalAuthMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || "";

    if (!header) {
      return next();
    }

    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication header."
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("_id name email role");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Account not found."
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token."
    });
  }
}

module.exports = optionalAuthMiddleware;