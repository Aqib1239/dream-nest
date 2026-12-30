const crypto = require("crypto");

const isProduction = process.env.NODE_ENV === "production";

const mongoUri = process.env.MONGO_URL || process.env.MONGO_URI || "";
const dbName = process.env.DB_NAME || "Dream_Nest";
const port = Number(process.env.PORT) || 3001;

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProduction) {
    throw new Error(
      "JWT_SECRET environment variable is required in production."
    );
  }
  jwtSecret = crypto.randomBytes(48).toString("hex");
  console.warn(
    "[config] JWT_SECRET is not set in server/.env. Using a temporary development secret (sessions reset on server restart). Add JWT_SECRET to server/.env for persistent local sessions."
  );
}

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

if (!isProduction) {
  for (const devOrigin of [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://localhost:3000",
  ]) {
    if (!allowedOrigins.includes(devOrigin)) {
      allowedOrigins.push(devOrigin);
    }
  }
}

module.exports = {
  isProduction,
  mongoUri,
  dbName,
  port,
  jwtSecret,
  allowedOrigins,
};
