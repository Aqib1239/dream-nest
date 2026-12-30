const router = require("express").Router();
const bcrypt = require("bcryptjs");

const Booking = require("../models/Booking");
const User = require("../models/User");
const Listing = require("../models/Listing");
const Inquiry = require("../models/Inquiry");
const { verifyToken, requireSelf } = require("../middleware/auth");
const { upload, deleteUploadedFile } = require("../middleware/upload");
const {
  PUBLIC_USER_SELECT,
  isValidObjectId,
  normalizeAssetPath,
  extractWishlistIds,
} = require("../utils/helpers");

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

/* ALL USER ROUTES REQUIRE AUTH + SELF OWNERSHIP */
router.use("/:userId", verifyToken, requireSelf);

/* DASHBOARD SUMMARY */
router.get("/:userId/dashboard", async (req, res, next) => {
  try {
    const { userId } = req.params;
    const [
      user,
      tripsCount,
      propertiesCount,
      pendingRequestsCount,
      acceptedHostBookings,
      openInquiriesCount,
    ] = await Promise.all([
      User.findById(userId),
      Booking.countDocuments({ customerId: userId }),
      Listing.countDocuments({ creator: userId }),
      Booking.countDocuments({ hostId: userId, status: "pending" }),
      Booking.find({ hostId: userId, status: "accepted" }).select("totalPrice"),
      Inquiry.countDocuments({ hostId: userId, status: "open" }),
    ]);

    const earnings = acceptedHostBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
    const savedIds = extractWishlistIds(user?.wishList || []);

    return res.status(200).json({
      savedCount: savedIds.length,
      collectionsCount: user?.collections?.length || 0,
      tripsCount,
      propertiesCount,
      pendingRequestsCount,
      openInquiriesCount,
      acceptedRevenue: earnings,
    });
  } catch (err) {
    next(err);
  }
});

/* GET PROFILE */
router.get("/:userId/profile", async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found." });
    const safeUser = user.toJSON();
    safeUser.wishList = await hydrateWishList(user.wishList);
    return res.status(200).json({ user: safeUser });
  } catch (err) {
    next(err);
  }
});

/* UPDATE PROFILE */
router.patch(
  "/:userId/profile",
  upload.single("profileImage"),
  async (req, res, next) => {
    try {
      const user = await User.findById(req.params.userId);
      if (!user) return res.status(404).json({ message: "User not found." });

      if (req.body.firstName !== undefined) {
        const val = String(req.body.firstName).trim();
        if (!val) return res.status(400).json({ message: "First name cannot be empty." });
        user.firstName = val;
      }
      if (req.body.lastName !== undefined) {
        const val = String(req.body.lastName).trim();
        if (!val) return res.status(400).json({ message: "Last name cannot be empty." });
        user.lastName = val;
      }
      if (req.body.bio !== undefined) user.bio = String(req.body.bio).trim().slice(0, 400);
      if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim().slice(0, 40);
      if (req.body.location !== undefined) {
        user.location = String(req.body.location).trim().slice(0, 100);
      }

      if (req.file) {
        deleteUploadedFile(user.profileImagePath);
        user.profileImagePath = normalizeAssetPath(
          req.file.path.replace(/^.*?(?=uploads[\\/])/, "")
        );
      }

      await user.save();
      const safeUser = user.toJSON();
      safeUser.wishList = await hydrateWishList(user.wishList);
      return res.status(200).json({ message: "Profile updated.", user: safeUser });
    } catch (err) {
      next(err);
    }
  }
);

/* CHANGE PASSWORD */
router.patch("/:userId/password", async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Both current and new passwords are required." });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters." });
    }

    const user = await User.findById(req.params.userId).select("+password");
    if (!user) return res.status(404).json({ message: "User not found." });

    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      return res.status(400).json({ message: "Current password is incorrect." });
    }

    const salt = await bcrypt.genSalt(12);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    return res.status(200).json({ message: "Password changed successfully." });
  } catch (err) {
    next(err);
  }
});

/* GET TRIP LIST (GUEST BOOKINGS) */
router.get("/:userId/trips", async (req, res, next) => {
  try {
    const trips = await Booking.find({ customerId: req.params.userId })
      .sort({ createdAt: -1 })
      .populate("customerId", PUBLIC_USER_SELECT)
      .populate("hostId", PUBLIC_USER_SELECT)
      .populate("listingId");

    return res.status(200).json(trips);
  } catch (err) {
    next(err);
  }
});

/* GET HYDRATED WISHLIST */
router.get("/:userId/wishlist", async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found." });
    const hydrated = await hydrateWishList(user.wishList);
    return res.status(200).json({ wishList: hydrated });
  } catch (err) {
    next(err);
  }
});

/* COLLECTIONS CRUD */
router.get("/:userId/collections", async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).populate({
      path: "collections.listings",
      populate: { path: "creator", select: PUBLIC_USER_SELECT },
    });
    if (!user) return res.status(404).json({ message: "User not found." });
    return res.status(200).json({ collections: user.collections || [] });
  } catch (err) {
    next(err);
  }
});

router.post("/:userId/collections", async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const description = String(req.body.description || "").trim().slice(0, 200);
    if (!name) {
      return res.status(400).json({ message: "Collection name is required." });
    }
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found." });

    user.collections.push({ name, description, listings: [] });
    await user.save();

    await user.populate({
      path: "collections.listings",
      populate: { path: "creator", select: PUBLIC_USER_SELECT },
    });

    return res.status(201).json({ collections: user.collections });
  } catch (err) {
    next(err);
  }
});

router.patch("/:userId/collections/:collectionId", async (req, res, next) => {
  try {
    const { userId, collectionId } = req.params;
    if (!isValidObjectId(collectionId)) {
      return res.status(400).json({ message: "Invalid collection ID." });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found." });

    const collection = user.collections.id(collectionId);
    if (!collection) {
      return res.status(404).json({ message: "Collection not found." });
    }

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) return res.status(400).json({ message: "Collection name cannot be empty." });
      collection.name = name;
    }
    if (req.body.description !== undefined) {
      collection.description = String(req.body.description).trim().slice(0, 200);
    }
    if (req.body.listingId !== undefined) {
      const { listingId, action = "toggle" } = req.body;
      if (!isValidObjectId(listingId)) {
        return res.status(400).json({ message: "Invalid property ID." });
      }
      const listingExists = await Listing.exists({ _id: listingId });
      if (!listingExists) {
        return res.status(404).json({ message: "Property not found." });
      }
      const hasIt = collection.listings.some((id) => id.toString() === listingId);
      if (action === "add" && !hasIt) {
        collection.listings.push(listingId);
      } else if (action === "remove" && hasIt) {
        collection.listings = collection.listings.filter((id) => id.toString() !== listingId);
      } else if (action === "toggle") {
        collection.listings = hasIt
          ? collection.listings.filter((id) => id.toString() !== listingId)
          : [...collection.listings, listingId];
      }
    }

    await user.save();
    await user.populate({
      path: "collections.listings",
      populate: { path: "creator", select: PUBLIC_USER_SELECT },
    });

    return res.status(200).json({ collections: user.collections });
  } catch (err) {
    next(err);
  }
});

router.delete("/:userId/collections/:collectionId", async (req, res, next) => {
  try {
    const { userId, collectionId } = req.params;
    if (!isValidObjectId(collectionId)) {
      return res.status(400).json({ message: "Invalid collection ID." });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found." });

    const collection = user.collections.id(collectionId);
    if (!collection) {
      return res.status(404).json({ message: "Collection not found." });
    }

    collection.deleteOne();
    await user.save();

    await user.populate({
      path: "collections.listings",
      populate: { path: "creator", select: PUBLIC_USER_SELECT },
    });

    return res.status(200).json({ collections: user.collections });
  } catch (err) {
    next(err);
  }
});

/* GET PROPERTY LIST (OWNER'S LISTINGS, INCLUDING PAUSED) */
router.get("/:userId/properties", async (req, res, next) => {
  try {
    const properties = await Listing.find({ creator: req.params.userId })
      .sort({ createdAt: -1 })
      .populate("creator", PUBLIC_USER_SELECT);
    return res.status(200).json(properties);
  } catch (err) {
    next(err);
  }
});

/* GET RESERVATION LIST (INCOMING HOST BOOKING REQUESTS) */
router.get("/:userId/reservations", async (req, res, next) => {
  try {
    const reservations = await Booking.find({ hostId: req.params.userId })
      .sort({ createdAt: -1 })
      .populate("customerId", PUBLIC_USER_SELECT)
      .populate("hostId", PUBLIC_USER_SELECT)
      .populate("listingId");

    return res.status(200).json(reservations);
  } catch (err) {
    next(err);
  }
});

/* GET USER INQUIRIES (SENT & RECEIVED) */
router.get("/:userId/inquiries", async (req, res, next) => {
  try {
    const { userId } = req.params;
    const [sent, received] = await Promise.all([
      Inquiry.find({ senderId: userId })
        .sort({ createdAt: -1 })
        .populate("listingId", "title city country listingPhotoPaths price")
        .populate("hostId", PUBLIC_USER_SELECT),
      Inquiry.find({ hostId: userId })
        .sort({ createdAt: -1 })
        .populate("listingId", "title city country listingPhotoPaths price")
        .populate("senderId", PUBLIC_USER_SELECT),
    ]);

    return res.status(200).json({ sent, received });
  } catch (err) {
    next(err);
  }
});

/* TOGGLE LISTING IN WISHLIST (BACKWARDS COMPATIBLE PATH) */
router.patch("/:userId/:listingId", async (req, res, next) => {
  try {
    const { userId, listingId } = req.params;
    if (!isValidObjectId(listingId)) {
      return res.status(400).json({ message: "Invalid property ID." });
    }

    const [user, listing] = await Promise.all([
      User.findById(userId),
      Listing.findById(listingId),
    ]);

    if (!user) return res.status(404).json({ message: "User not found." });
    if (!listing) return res.status(404).json({ message: "Property not found." });

    const currentIds = extractWishlistIds(user.wishList);
    const exists = currentIds.includes(listingId);

    // Store clean ObjectId references (migrating away from stale embedded objects)
    const nextIds = exists
      ? currentIds.filter((id) => id !== listingId)
      : [...currentIds, listingId];

    user.wishList = nextIds;
    user.markModified("wishList");
    await user.save();

    const hydrated = await hydrateWishList(nextIds);

    return res.status(200).json({
      message: exists
        ? "Removed from saved properties."
        : "Saved to your wishlist.",
      saved: !exists,
      wishList: hydrated,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
