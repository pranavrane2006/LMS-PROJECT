
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

function createToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from environment variables.");
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function validInstructorCode(code) {
  return (
    typeof code === "string" &&
    code.trim().length >= 6 &&
    code.trim().length <= 64
  );
}

exports.register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role = "student",
      instructorCode,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    }

    if (!["student", "instructor"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role.",
      });
    }

    let instructorCodeHash;

    if (role === "instructor") {
      if (!validInstructorCode(instructorCode)) {
        return res.status(400).json({
          success: false,
          message: "Instructor code must be 6 to 64 characters.",
        });
      }

      instructorCodeHash = await bcrypt.hash(
        instructorCode.trim(),
        12
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      ...(instructorCodeHash && { instructorCodeHash }),
    });

    const token = createToken(user);

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, instructorCode } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    }).select("+password +instructorCodeHash");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (user.role === "instructor") {
      if (!validInstructorCode(instructorCode)) {
        return res.status(400).json({
          success: false,
          message: "A valid instructor code is required.",
        });
      }

      // Existing instructor accounts can establish their code
      // the first time they log in after this update.
      if (!user.instructorCodeHash) {
        user.instructorCodeHash = await bcrypt.hash(
          instructorCode.trim(),
          12
        );
        await user.save();
      } else {
        const codeMatches = await bcrypt.compare(
          instructorCode.trim(),
          user.instructorCodeHash
        );

        if (!codeMatches) {
          return res.status(401).json({
            success: false,
            message: "Invalid instructor code.",
          });
        }
      }
    }

    const token = createToken(user);

    return res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
};

// JWTs are stateless. The client removes its token on logout.
exports.logout = (req, res) => {
  return res.json({
    success: true,
    message: "Logout successful. Please remove the token on the client.",
  });
};

exports.getProfile = (req, res) => {
  return res.json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
};
