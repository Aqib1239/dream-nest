const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { mongoUri, dbName, port, allowedOrigins, isProduction } = require("./config/env");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/auth");
const listingRoutes = require("./routes/listing");
const bookingRoutes = require("./routes/booking");
const userRoutes = require("./routes/user");
const inquiryRoutes = require("./routes/inquiry");
const assistantRoutes = require("./routes/assistant");

const app = express();

/* SECURITY HEADERS */
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

/* CORS */
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin) || !isProduction) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

/* BODY PARSERS */
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

/* RATE LIMITING ON AUTH */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Please try again later." },
});

/* DATABASE CONNECTION HELPER */
let connectPromise = null;
async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!mongoUri) {
    throw new Error("MONGO_URI or MONGO_URL environment variable is not set.");
  }
  if (!connectPromise) {
    connectPromise = mongoose
      .connect(mongoUri, {
        dbName,
        serverSelectionTimeoutMS: 10000,
      })
      .then(() => {
        console.log(`[db] Connected to MongoDB database: ${dbName}`);
      })
      .catch((err) => {
        connectPromise = null;
        throw err;
      });
  }
  return connectPromise;
}

/* STATIC UPLOADS */
app.use(
  "/uploads",
  express.static(path.join(__dirname, "public", "uploads"), {
    maxAge: isProduction ? "7d" : 0,
  })
);

/* ENSURE DB CONNECTION ON SERVERLESS INVOCATIONS (BEFORE ROUTES) */
if (require.main !== module) {
  app.use(async (req, _res, next) => {
    if (req.path === "/health") return next();
    try {
      await connectDB();
      next();
    } catch (err) {
      next(err);
    }
  });
}

/* HEALTH CHECK */
app.get("/health", (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? "ok" : "degraded",
    db: dbReady ? "connected" : "disconnected",
    service: "dream-nest-api",
    timestamp: new Date().toISOString(),
  });
});

/* API ROUTES */
app.use("/auth", authLimiter, authRoutes);
app.use("/properties", listingRoutes);
app.use("/bookings", bookingRoutes);
app.use("/users", userRoutes);
app.use("/inquiries", inquiryRoutes);
app.use("/assistant", assistantRoutes);

/* 404 HANDLER */
app.use((_req, res) => {
  res.status(404).json({ message: "API route not found." });
});

/* ERROR HANDLER */
app.use(errorHandler);

if (require.main === module) {
  connectDB()
    .then(() => {
      app.listen(port, () => {
        console.log(`[server] Dream Nest API listening on http://localhost:${port}`);
      });
    })
    .catch((err) => {
      console.error("[server] Startup failed:", err.message);
      process.exit(1);
    });
}

module.exports = app;
