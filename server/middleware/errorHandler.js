const multer = require("multer");
const { isProduction } = require("../config/env");

function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Uploaded image exceeds the 6 MB limit." });
    }
    if (err.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({ message: "You can upload up to 10 images at a time." });
    }
    return res.status(400).json({ message: `Upload error: ${err.message}` });
  }

  if (err.name === "ValidationError") {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      message: details[0] || "Invalid input data.",
      details,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid identifier format." });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "value";
    return res.status(409).json({ message: `A record with that ${field} already exists.` });
  }

  const statusCode = err.statusCode || err.status || 500;
  if (statusCode >= 500) {
    console.error("[server error]", err.message);
  }

  return res.status(statusCode).json({
    message:
      statusCode >= 500 && isProduction
        ? "An unexpected server error occurred."
        : err.message || "Request failed.",
  });
}

module.exports = errorHandler;
