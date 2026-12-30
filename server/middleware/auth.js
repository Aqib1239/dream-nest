const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { jwtSecret } = require("../config/env");
const { isValidObjectId } = require("../utils/helpers");

async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication required. Please sign in." });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: "Authentication token missing." });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, jwtSecret);
    } catch (err) {
      const msg =
        err.name === "TokenExpiredError"
          ? "Your session has expired. Please sign in again."
          : "Invalid authentication token.";
      return res.status(401).json({ message: msg, code: err.name });
    }

    if (!decoded?.id || !isValidObjectId(decoded.id)) {
      return res.status(401).json({ message: "Invalid token payload." });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "Account no longer exists." });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireSelf(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required." });
  }
  const { userId } = req.params;
  if (!isValidObjectId(userId)) {
    return res.status(400).json({ message: "Invalid user ID." });
  }
  if (req.user._id.toString() !== userId && req.user.role !== "admin") {
    return res.status(403).json({ message: "You do not have permission to access this resource." });
  }
  next();
}

module.exports = { verifyToken, requireSelf };
