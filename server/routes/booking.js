const router = require("express").Router();
const Booking = require("../models/Booking");
const Listing = require("../models/Listing");
const { verifyToken } = require("../middleware/auth");
const {
  PUBLIC_USER_SELECT,
  isValidObjectId,
  parseIsoDay,
  toIsoDateString,
} = require("../utils/helpers");

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/* CREATE BOOKING REQUEST (PROTECTED, SERVER-VALIDATED) */
router.post("/create", verifyToken, async (req, res, next) => {
  try {
    const { listingId, startDate, endDate, guests = 1, message = "" } = req.body;

    if (!isValidObjectId(listingId)) {
      return res.status(400).json({ message: "Invalid property ID." });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: "Property not found." });
    }

    if (!listing.isAvailable) {
      return res.status(409).json({ message: "This property is currently paused and not accepting requests." });
    }

    if (listing.creator.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot request a booking on your own property." });
    }

    const startObj = parseIsoDay(startDate);
    const endObj = parseIsoDay(endDate);
    if (!startObj || !endObj) {
      return res.status(400).json({ message: "Please provide valid check-in and check-out dates." });
    }

    const now = new Date();
    const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (startObj < todayUtc) {
      return res.status(400).json({ message: "Check-in date cannot be in the past." });
    }

    const nights = Math.round((endObj - startObj) / MS_PER_DAY);
    if (nights < 1) {
      return res.status(400).json({ message: "Check-out date must be at least 1 night after check-in." });
    }
    if (nights > 90) {
      return res.status(400).json({ message: "Single booking requests are limited to 90 nights." });
    }

    const guestCount = Math.max(1, parseInt(guests, 10) || 1);
    if (guestCount > listing.guestCount) {
      return res.status(400).json({
        message: `This property accommodates up to ${listing.guestCount} guests.`,
      });
    }

    // Check overlapping pending/accepted bookings for this listing
    const conflict = await Booking.findOne({
      listingId: listing._id,
      status: { $in: ["pending", "accepted"] },
      startDateObj: { $lt: endObj },
      endDateObj: { $gt: startObj },
    });

    if (conflict) {
      return res.status(409).json({
        message:
          "Those dates overlap an existing booking or pending request. Please choose different dates.",
      });
    }

    const serverTotalPrice = Math.round(listing.price * nights * 100) / 100;

    const newBooking = await Booking.create({
      customerId: req.user._id,
      hostId: listing.creator,
      listingId: listing._id,
      startDate: toIsoDateString(startObj),
      endDate: toIsoDateString(endObj),
      startDateObj: startObj,
      endDateObj: endObj,
      nights,
      guests: guestCount,
      nightlyPrice: listing.price,
      totalPrice: serverTotalPrice,
      status: "pending",
      message: String(message || "").trim().slice(0, 1000),
    });

    const populated = await newBooking.populate([
      { path: "customerId", select: PUBLIC_USER_SELECT },
      { path: "hostId", select: PUBLIC_USER_SELECT },
      { path: "listingId" },
    ]);

    return res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

/* GET SINGLE BOOKING (PARTICIPANTS ONLY) */
router.get("/:bookingId", verifyToken, async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    if (!isValidObjectId(bookingId)) {
      return res.status(400).json({ message: "Invalid booking ID." });
    }

    const booking = await Booking.findById(bookingId)
      .populate("customerId", PUBLIC_USER_SELECT)
      .populate("hostId", PUBLIC_USER_SELECT)
      .populate("listingId");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    const userId = req.user._id.toString();
    const isGuest = booking.customerId?._id?.toString() === userId;
    const isHost = booking.hostId?._id?.toString() === userId;

    if (!isGuest && !isHost && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to view this booking." });
    }

    return res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
});

/* UPDATE BOOKING STATUS (ACCEPT / REJECT / CANCEL) */
router.patch("/:bookingId/status", verifyToken, async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const nextStatus = String(req.body.status || "").trim().toLowerCase();
    const hostNote = String(req.body.hostNote || "").trim().slice(0, 500);

    if (!isValidObjectId(bookingId)) {
      return res.status(400).json({ message: "Invalid booking ID." });
    }

    if (!["accepted", "rejected", "cancelled"].includes(nextStatus)) {
      return res.status(400).json({ message: "Status must be accepted, rejected, or cancelled." });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    const userId = req.user._id.toString();
    const isGuest = booking.customerId.toString() === userId;
    const isHost = booking.hostId.toString() === userId;

    if (!isGuest && !isHost && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to update this booking." });
    }

    if (nextStatus === "accepted" || nextStatus === "rejected") {
      if (!isHost && req.user.role !== "admin") {
        return res.status(403).json({ message: "Only the property host can accept or reject requests." });
      }
      if (booking.status !== "pending") {
        return res.status(409).json({
          message: `Cannot change a ${booking.status} booking to ${nextStatus}.`,
        });
      }
      if (nextStatus === "accepted") {
        const conflict = await Booking.findOne({
          _id: { $ne: booking._id },
          listingId: booking.listingId,
          status: "accepted",
          startDateObj: { $lt: booking.endDateObj },
          endDateObj: { $gt: booking.startDateObj },
        });
        if (conflict) {
          return res.status(409).json({
            message: "Another booking has already been accepted for overlapping dates.",
          });
        }
      }
      booking.hostNote = hostNote;
    }

    if (nextStatus === "cancelled") {
      if (!["pending", "accepted"].includes(booking.status)) {
        return res.status(409).json({
          message: `This booking is already ${booking.status}.`,
        });
      }
      if (isHost && hostNote) {
        booking.hostNote = hostNote;
      }
    }

    booking.status = nextStatus;
    await booking.save();

    const populated = await booking.populate([
      { path: "customerId", select: PUBLIC_USER_SELECT },
      { path: "hostId", select: PUBLIC_USER_SELECT },
      { path: "listingId" },
    ]);

    return res.status(200).json(populated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
