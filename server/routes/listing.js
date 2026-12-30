const router = require("express").Router();
const Listing = require("../models/Listing");
const Booking = require("../models/Booking");
const User = require("../models/User");
const { upload, deleteUploadedFile } = require("../middleware/upload");
const { verifyToken } = require("../middleware/auth");
const {
  PUBLIC_USER_SELECT,
  isValidObjectId,
  escapeRegex,
  normalizeAssetPath,
  normalizeAmenities,
  normalizeStringList,
} = require("../utils/helpers");

function extractUploadPath(file) {
  return normalizeAssetPath(file.path.replace(/^.*?(?=uploads[\\/])/, ""));
}

const CURATED_COLLECTIONS = [
  {
    slug: "remote-work",
    title: "Remote-Work Sanctuaries",
    subtitle: "High-speed Wifi, quiet studies, and natural daylight built for deep focus.",
    filter: {
      amenities: { $in: ["Dedicated workspace", "Wifi"] },
    },
    strictQuery: { amenities: { $all: ["Dedicated workspace", "Wifi"] } },
  },
  {
    slug: "terraces-views",
    title: "Slow Mornings & Terraces",
    subtitle: "Private balconies, coastal decks, and outdoor dining built for golden hour.",
    strictQuery: {
      amenities: {
        $in: ["Private patio or Balcony", "Outdoor dining area", "Garden"],
      },
    },
  },
  {
    slug: "family-retreats",
    title: "Contemporary Family Homes",
    subtitle: "Multi-bedroom residences with full kitchens, generous living areas, and calm grounds.",
    strictQuery: {
      bedroomCount: { $gte: 3 },
      guestCount: { $gte: 5 },
    },
  },
  {
    slug: "architectural-escapes",
    title: "Architectural Escapes",
    subtitle: "Sculptural villas, timber barns, and cliffside homes designed around their landscape.",
    strictQuery: {
      $or: [{ isFeatured: true }, { lifestyleTags: "Architectural" }],
    },
  },
];

/* OVERVIEW METADATA FOR HOMEPAGE (REAL DB AGGREGATIONS) */
router.get("/meta/overview", async (_req, res, next) => {
  try {
    const [
      totalListings,
      featuredListings,
      recentListings,
      categoryStats,
      destinationStats,
      priceStats,
    ] = await Promise.all([
      Listing.countDocuments({ isAvailable: true }),
      Listing.find({ isAvailable: true })
        .sort({ isFeatured: -1, createdAt: -1 })
        .limit(5)
        .populate("creator", PUBLIC_USER_SELECT),
      Listing.find({ isAvailable: true })
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("creator", PUBLIC_USER_SELECT),
      Listing.aggregate([
        { $match: { isAvailable: true } },
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            samplePhoto: { $first: { $arrayElemAt: ["$listingPhotoPaths", 0] } },
            avgPrice: { $avg: "$price" },
          },
        },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Listing.aggregate([
        { $match: { isAvailable: true } },
        {
          $group: {
            _id: { city: "$city", country: "$country" },
            province: { $first: "$province" },
            count: { $sum: 1 },
            avgPrice: { $avg: "$price" },
            minPrice: { $min: "$price" },
            samplePhoto: { $first: { $arrayElemAt: ["$listingPhotoPaths", 0] } },
          },
        },
        { $sort: { count: -1, avgPrice: -1 } },
        { $limit: 6 },
      ]),
      Listing.aggregate([
        { $match: { isAvailable: true } },
        {
          $group: {
            _id: null,
            minPrice: { $min: "$price" },
            maxPrice: { $max: "$price" },
            avgPrice: { $avg: "$price" },
          },
        },
      ]),
    ]);

    const usedCollectionPhotos = new Set();
    const collections = [];
    for (const col of CURATED_COLLECTIONS) {
      const query = { isAvailable: true, ...col.strictQuery };
      const [count, candidates] = await Promise.all([
        Listing.countDocuments(query),
        Listing.find(query)
          .sort({ isFeatured: -1, createdAt: -1 })
          .limit(6)
          .select("listingPhotoPaths title"),
      ]);
      const picked =
        candidates.find(
          (c) =>
            c.listingPhotoPaths?.[0] &&
            !usedCollectionPhotos.has(c.listingPhotoPaths[0])
        ) || candidates[0];
      const coverPhoto = picked?.listingPhotoPaths?.[0] || "";
      if (coverPhoto) usedCollectionPhotos.add(coverPhoto);
      collections.push({
        slug: col.slug,
        title: col.title,
        subtitle: col.subtitle,
        count,
        coverPhoto,
      });
    }

    return res.status(200).json({
      totalListings,
      featured: featuredListings,
      recent: recentListings,
      categories: categoryStats.map((c) => ({
        label: c._id,
        count: c.count,
        samplePhoto: c.samplePhoto || "",
        avgPrice: Math.round(c.avgPrice || 0),
      })),
      destinations: destinationStats.map((d) => ({
        city: d._id.city,
        country: d._id.country,
        province: d.province || "",
        count: d.count,
        avgPrice: Math.round(d.avgPrice || 0),
        minPrice: d.minPrice || 0,
        coverPhoto: d.samplePhoto || "",
      })),
      collections,
      priceRange: priceStats[0]
        ? {
            min: priceStats[0].minPrice,
            max: priceStats[0].maxPrice,
            avg: Math.round(priceStats[0].avgPrice),
          }
        : { min: 0, max: 1000, avg: 0 },
    });
  } catch (err) {
    next(err);
  }
});

/* CREATE LISTING (PROTECTED) */
router.post(
  "/create",
  verifyToken,
  upload.array("listingPhotos", 10),
  async (req, res, next) => {
    try {
      const {
        category,
        type,
        streetAddress,
        aptSuite = "",
        neighborhood = "",
        city,
        province,
        country,
        guestCount,
        bedroomCount,
        bedCount,
        bathroomCount,
        areaSqFt,
        amenities,
        title,
        description,
        highlight,
        highlightDesc,
        price,
        lifestyleTags,
        nearbyHighlights,
      } = req.body;

      const listingPhotos = req.files || [];
      if (!listingPhotos.length) {
        return res.status(400).json({ message: "Please upload at least one property photo." });
      }

      if (!category || !type || !streetAddress || !city || !province || !country || !title || !description || !highlight || !highlightDesc) {
        return res.status(400).json({ message: "Please fill in all required property details." });
      }

      const numPrice = Number(price);
      if (!Number.isFinite(numPrice) || numPrice < 1) {
        return res.status(400).json({ message: "Nightly price must be a positive number." });
      }

      const listingPhotoPaths = listingPhotos.map(extractUploadPath);

      const newListing = await Listing.create({
        creator: req.user._id,
        category: String(category).trim(),
        type: String(type).trim(),
        streetAddress: String(streetAddress).trim(),
        aptSuite: String(aptSuite).trim(),
        neighborhood: String(neighborhood).trim(),
        city: String(city).trim(),
        province: String(province).trim(),
        country: String(country).trim(),
        guestCount: Math.max(1, Number(guestCount) || 1),
        bedroomCount: Math.max(0, Number(bedroomCount) ?? 1),
        bedCount: Math.max(1, Number(bedCount) || 1),
        bathroomCount: Math.max(1, Number(bathroomCount) || 1),
        areaSqFt: areaSqFt ? Number(areaSqFt) : null,
        amenities: normalizeAmenities(amenities),
        lifestyleTags: normalizeStringList(lifestyleTags),
        nearbyHighlights: normalizeStringList(nearbyHighlights),
        listingPhotoPaths,
        title: String(title).trim(),
        description: String(description).trim(),
        highlight: String(highlight).trim(),
        highlightDesc: String(highlightDesc).trim(),
        price: numPrice,
      });

      const populated = await newListing.populate("creator", PUBLIC_USER_SELECT);
      return res.status(201).json(populated);
    } catch (err) {
      next(err);
    }
  }
);

/* COMPARE LISTINGS */
router.post("/compare", async (req, res, next) => {
  try {
    const rawIds = Array.isArray(req.body.ids) ? req.body.ids : [];
    const validIds = [...new Set(rawIds.filter(isValidObjectId))].slice(0, 4);
    if (validIds.length === 0) {
      return res.status(200).json({ listings: [] });
    }
    const listings = await Listing.find({ _id: { $in: validIds } }).populate(
      "creator",
      PUBLIC_USER_SELECT
    );
    const byId = new Map(listings.map((l) => [l._id.toString(), l]));
    const ordered = validIds.map((id) => byId.get(id)).filter(Boolean);
    return res.status(200).json({ listings: ordered });
  } catch (err) {
    next(err);
  }
});

/* GET LISTINGS WITH FULL DISCOVERY FILTERS */
router.get("/", async (req, res, next) => {
  try {
    const {
      category,
      search,
      city,
      country,
      type,
      minPrice,
      maxPrice,
      bedrooms,
      bathrooms,
      guests,
      amenities,
      collection,
      lifestyle,
      featured,
      sort = "newest",
      page,
      limit,
      includeUnavailable,
      paginated,
    } = req.query;

    const filter = {};
    if (includeUnavailable !== "true") {
      filter.isAvailable = true;
    }

    if (category && category !== "All") {
      filter.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, "i");
    }
    if (type && type !== "All") {
      filter.type = String(type).trim();
    }
    if (city) {
      filter.city = new RegExp(escapeRegex(String(city).trim()), "i");
    }
    if (country) {
      filter.country = new RegExp(escapeRegex(String(country).trim()), "i");
    }
    if (lifestyle) {
      filter.lifestyleTags = new RegExp(escapeRegex(String(lifestyle).trim()), "i");
    }
    if (featured === "true") {
      filter.isFeatured = true;
    }

    if (collection) {
      const colDef = CURATED_COLLECTIONS.find((c) => c.slug === String(collection));
      if (colDef) {
        Object.assign(filter, colDef.strictQuery);
      }
    }

    if (minPrice !== undefined && minPrice !== "") {
      const min = Number(minPrice);
      if (Number.isFinite(min) && min >= 0) {
        filter.price = { ...filter.price, $gte: min };
      }
    }
    if (maxPrice !== undefined && maxPrice !== "") {
      const max = Number(maxPrice);
      if (Number.isFinite(max) && max > 0) {
        filter.price = { ...filter.price, $lte: max };
      }
    }
    if (bedrooms !== undefined && bedrooms !== "") {
      const n = Number(bedrooms);
      if (Number.isFinite(n) && n >= 0) {
        filter.bedroomCount = { $gte: n };
      }
    }
    if (bathrooms !== undefined && bathrooms !== "") {
      const n = Number(bathrooms);
      if (Number.isFinite(n) && n >= 1) {
        filter.bathroomCount = { $gte: n };
      }
    }
    if (guests !== undefined && guests !== "") {
      const n = Number(guests);
      if (Number.isFinite(n) && n >= 1) {
        filter.guestCount = { $gte: n };
      }
    }

    if (amenities) {
      const requiredAmenities = normalizeAmenities(amenities);
      if (requiredAmenities.length > 0) {
        filter.amenities = {
          $all: requiredAmenities.map((a) => new RegExp(escapeRegex(a), "i")),
        };
      }
    }

    if (search && String(search).trim() !== "" && String(search).trim().toLowerCase() !== "all") {
      const rx = new RegExp(escapeRegex(String(search).trim()), "i");
      const searchClause = {
        $or: [
          { title: rx },
          { category: rx },
          { city: rx },
          { province: rx },
          { country: rx },
          { neighborhood: rx },
          { type: rx },
          { description: rx },
          { highlight: rx },
          { amenities: rx },
          { lifestyleTags: rx },
        ],
      };
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, searchClause];
        delete filter.$or;
      } else {
        Object.assign(filter, searchClause);
      }
    }

    const sortMap = {
      newest: { createdAt: -1 },
      featured: { isFeatured: -1, createdAt: -1 },
      price_asc: { price: 1, createdAt: -1 },
      price_desc: { price: -1, createdAt: -1 },
      bedrooms_desc: { bedroomCount: -1, price: -1 },
    };
    const sortObj = sortMap[sort] || sortMap.newest;

    const shouldPaginate = paginated === "true" || page !== undefined || limit !== undefined;
    if (shouldPaginate) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 9));
      const skip = (pageNum - 1) * limitNum;

      const [listings, total] = await Promise.all([
        Listing.find(filter)
          .sort(sortObj)
          .skip(skip)
          .limit(limitNum)
          .populate("creator", PUBLIC_USER_SELECT),
        Listing.countDocuments(filter),
      ]);

      return res.status(200).json({
        listings,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      });
    }

    const listings = await Listing.find(filter)
      .sort(sortObj)
      .populate("creator", PUBLIC_USER_SELECT);
    return res.status(200).json(listings);
  } catch (err) {
    next(err);
  }
});

/* GET LISTINGS BY SEARCH (BACKWARDS-COMPATIBLE) */
router.get("/search/:search", async (req, res, next) => {
  try {
    const rawSearch = String(req.params.search || "").trim();
    const filter = { isAvailable: true };

    if (rawSearch && rawSearch.toLowerCase() !== "all") {
      const rx = new RegExp(escapeRegex(rawSearch), "i");
      filter.$or = [
        { category: rx },
        { title: rx },
        { city: rx },
        { province: rx },
        { country: rx },
        { neighborhood: rx },
        { type: rx },
        { description: rx },
        { amenities: rx },
        { lifestyleTags: rx },
      ];
    }

    const listings = await Listing.find(filter)
      .sort({ isFeatured: -1, createdAt: -1 })
      .populate("creator", PUBLIC_USER_SELECT);

    return res.status(200).json(listings);
  } catch (err) {
    next(err);
  }
});

/* GET SINGLE LISTING DETAILS */
router.get("/:listingId", async (req, res, next) => {
  try {
    const { listingId } = req.params;
    if (!isValidObjectId(listingId)) {
      return res.status(400).json({ message: "Invalid property ID." });
    }

    const listing = await Listing.findById(listingId).populate(
      "creator",
      PUBLIC_USER_SELECT
    );
    if (!listing) {
      return res.status(404).json({ message: "Property not found." });
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const [activeBookings, similarListings] = await Promise.all([
      Booking.find({
        listingId: listing._id,
        status: { $in: ["pending", "accepted"] },
        endDateObj: { $gte: today },
      })
        .select("startDate endDate status -_id")
        .sort({ startDateObj: 1 }),
      Listing.find({
        _id: { $ne: listing._id },
        isAvailable: true,
        $or: [
          { category: listing.category },
          { city: listing.city },
          { country: listing.country },
        ],
      })
        .sort({ isFeatured: -1, createdAt: -1 })
        .limit(3)
        .populate("creator", PUBLIC_USER_SELECT),
    ]);

    return res.status(200).json({
      ...listing.toJSON(),
      bookedDates: activeBookings,
      similar: similarListings,
    });
  } catch (err) {
    next(err);
  }
});

/* UPDATE LISTING (PROTECTED, OWNER ONLY) */
router.patch(
  "/:listingId",
  verifyToken,
  upload.array("listingPhotos", 10),
  async (req, res, next) => {
    try {
      const { listingId } = req.params;
      if (!isValidObjectId(listingId)) {
        return res.status(400).json({ message: "Invalid property ID." });
      }

      const listing = await Listing.findById(listingId);
      if (!listing) {
        return res.status(404).json({ message: "Property not found." });
      }

      if (
        listing.creator.toString() !== req.user._id.toString() &&
        req.user.role !== "admin"
      ) {
        return res.status(403).json({ message: "You can only edit your own listings." });
      }

      const allowedTextFields = [
        "category",
        "type",
        "streetAddress",
        "aptSuite",
        "neighborhood",
        "city",
        "province",
        "country",
        "title",
        "description",
        "highlight",
        "highlightDesc",
      ];
      for (const field of allowedTextFields) {
        if (req.body[field] !== undefined) {
          listing[field] = String(req.body[field]).trim();
        }
      }

      const numericFields = [
        ["guestCount", 1],
        ["bedroomCount", 0],
        ["bedCount", 1],
        ["bathroomCount", 1],
        ["price", 1],
      ];
      for (const [field, minVal] of numericFields) {
        if (req.body[field] !== undefined && req.body[field] !== "") {
          const val = Number(req.body[field]);
          if (!Number.isFinite(val) || val < minVal) {
            return res.status(400).json({ message: `Invalid value for ${field}.` });
          }
          listing[field] = val;
        }
      }

      if (req.body.areaSqFt !== undefined) {
        listing.areaSqFt = req.body.areaSqFt ? Number(req.body.areaSqFt) : null;
      }
      if (req.body.amenities !== undefined) {
        listing.amenities = normalizeAmenities(req.body.amenities);
      }
      if (req.body.lifestyleTags !== undefined) {
        listing.lifestyleTags = normalizeStringList(req.body.lifestyleTags);
      }
      if (req.body.nearbyHighlights !== undefined) {
        listing.nearbyHighlights = normalizeStringList(req.body.nearbyHighlights);
      }
      if (req.body.isAvailable !== undefined) {
        listing.isAvailable =
          req.body.isAvailable === true || req.body.isAvailable === "true";
      }

      const newUploadedPaths = (req.files || []).map(extractUploadPath);
      if (req.body.existingPhotos !== undefined || newUploadedPaths.length > 0) {
        let keptPhotos = listing.listingPhotoPaths;
        if (req.body.existingPhotos !== undefined) {
          const parsed = normalizeStringList(req.body.existingPhotos).map(normalizeAssetPath);
          const removed = listing.listingPhotoPaths.filter((p) => !parsed.includes(p));
          removed.forEach(deleteUploadedFile);
          keptPhotos = parsed.filter((p) => listing.listingPhotoPaths.includes(p));
        }
        const merged = [...keptPhotos, ...newUploadedPaths];
        if (merged.length === 0) {
          return res.status(400).json({ message: "At least one property photo is required." });
        }
        listing.listingPhotoPaths = merged.slice(0, 10);
      }

      await listing.save();
      const updated = await listing.populate("creator", PUBLIC_USER_SELECT);
      return res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  }
);

/* DELETE LISTING (PROTECTED, OWNER ONLY) */
router.delete("/:listingId", verifyToken, async (req, res, next) => {
  try {
    const { listingId } = req.params;
    if (!isValidObjectId(listingId)) {
      return res.status(400).json({ message: "Invalid property ID." });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: "Property not found." });
    }

    if (
      listing.creator.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "You can only delete your own listings." });
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const activeAccepted = await Booking.countDocuments({
      listingId: listing._id,
      status: "accepted",
      endDateObj: { $gte: today },
    });

    if (activeAccepted > 0) {
      return res.status(409).json({
        message:
          "Cannot delete a property with active accepted bookings. Pause availability instead or cancel those bookings first.",
      });
    }

    // Cancel pending future bookings and remove from user wishlists/collections
    await Promise.all([
      Booking.updateMany(
        { listingId: listing._id, status: "pending" },
        {
          $set: {
            status: "cancelled",
            hostNote: "This property was removed by the host.",
          },
        }
      ),
      User.updateMany(
        {},
        {
          $pull: {
            wishList: listing._id,
            "collections.$[].listings": listing._id,
          },
        }
      ),
    ]);

    listing.listingPhotoPaths.forEach(deleteUploadedFile);
    await listing.deleteOne();

    return res.status(200).json({ message: "Property deleted successfully." });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
