const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const UPLOAD_ROOT = path.resolve(__dirname, "..", "public", "uploads");
const USER_UPLOAD_DIR = path.join(UPLOAD_ROOT, "user-media");

const uploadsDisabled =
  process.env.DISABLE_FILE_UPLOADS === "true" || Boolean(process.env.VERCEL);

const ALLOWED_MIME_TYPES = new Map([
  ["image/jpeg", ".jpg"],
  ["image/jpg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/avif", ".avif"],
]);

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

const storage = uploadsDisabled
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination(_req, _file, cb) {
        try {
          if (!fs.existsSync(USER_UPLOAD_DIR)) {
            fs.mkdirSync(USER_UPLOAD_DIR, { recursive: true });
          }
          cb(null, USER_UPLOAD_DIR);
        } catch (err) {
          cb(err);
        }
      },
      filename(_req, file, cb) {
        const extFromMime = ALLOWED_MIME_TYPES.get(file.mimetype.toLowerCase());
        const rawExt = path.extname(file.originalname || "").toLowerCase();
        const safeExt =
          extFromMime || (ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : ".jpg");
        const uniqueName = `${Date.now()}-${crypto
          .randomUUID()
          .slice(0, 12)}${safeExt}`;
        cb(null, uniqueName);
      },
    });

function fileFilter(_req, file, cb) {
  if (uploadsDisabled) {
    const err = new Error(
      "New image uploads are disabled in this deployment. Pre-uploaded seed photos are used instead."
    );
    err.statusCode = 403;
    return cb(err, false);
  }
  const mime = (file.mimetype || "").toLowerCase();
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime) || (ext && !ALLOWED_EXTENSIONS.has(ext))) {
    const err = new Error("Only JPEG, PNG, WebP, or AVIF images are allowed.");
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 6 * 1024 * 1024, // 6 MB per file
    files: 10,
  },
});

function deleteUploadedFile(relPath) {
  if (uploadsDisabled || !relPath || typeof relPath !== "string") return;
  const cleaned = relPath
    .replace(/\\/g, "/")
    .replace(/^\/?public\//, "")
    .replace(/^\/+/, "");
  // Only allow deleting user-uploaded media files (never curated property seed images)
  if (!cleaned.startsWith("uploads/user-media/")) return;
  const absPath = path.resolve(UPLOAD_ROOT, cleaned.replace(/^uploads\//, ""));
  if (!absPath.startsWith(USER_UPLOAD_DIR + path.sep)) return;
  try {
    if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
  } catch {
    // Non-fatal cleanup error
  }
}

module.exports = {
  upload,
  deleteUploadedFile,
  UPLOAD_ROOT,
  USER_UPLOAD_DIR,
  uploadsDisabled,
};
