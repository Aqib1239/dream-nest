const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Listing = require("../models/Listing");
const { jwtSecret } = require("../config/env");
const { upload } = require("../middleware/upload");
const { verifyToken } = require("../middleware/auth");
const {
  normalizeAssetPath,
  extractWishlistIds,
  PUBLIC_USER_SELECT,
} = require("../utils/helpers");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(userId) {
  return jwt.sign({ id: userId }, jwtSecret, { expiresIn: "7d" });
}

async function hydrateWishList(rawWishList) {
  const ids = extractWishlistIds(rawWishList);
  if (ids.length === 0) return [];
  const listings = await Listing.find({ _id: { $in: ids } }).populate(
    "creator",
    PUBLIC_USER_SELECT
  );
  const byId = new Map(listings.map((l) => [l._id.toString(), l]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

router.get("/", (_req, res) => {
  res.json({ service: "Dream Nest Auth API", status: "ok" });
});

/* USER REGISTER */
router.post("/register", upload.single("profileImage"), async (req, res, next) => {
  try {
    const firstName = String(req.body.firstName || "").trim();
    const lastName = String(req.body.lastName || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!firstName || !lastName) {
      return res.status(400).json({ message: "First name and last name are required." });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const profileImagePath = req.file
      ? normalizeAssetPath(req.file.path.replace(/^.*?(?=uploads[\\/])/, ""))
      : "";

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      profileImagePath,
    });

    const safeUser = newUser.toJSON();
    safeUser.wishList = [];
    const token = signToken(newUser._id.toString());

    return res.status(201).json({
      message: "Account created successfully.",
      user: safeUser,
      token,
    });
  } catch (err) {
    next(err);
  }
});

/* USER LOGIN */
router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = signToken(user._id.toString());
    const safeUser = user.toJSON();
    safeUser.wishList = await hydrateWishList(user.wishList);

    return res.status(200).json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

/* CURRENT AUTHENTICATED USER */
router.get("/me", verifyToken, async (req, res, next) => {
  try {
    const safeUser = req.user.toJSON();
    safeUser.wishList = await hydrateWishList(req.user.wishList);
    return res.status(200).json({ user: safeUser });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
