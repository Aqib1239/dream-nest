const router = require("express").Router();
const Inquiry = require("../models/Inquiry");
const Listing = require("../models/Listing");
const { verifyToken } = require("../middleware/auth");
const { PUBLIC_USER_SELECT, isValidObjectId } = require("../utils/helpers");

/* SEND INQUIRY TO PROPERTY HOST */
router.post("/", verifyToken, async (req, res, next) => {
  try {
    const { listingId, subject = "Property inquiry", message } = req.body;
    if (!isValidObjectId(listingId)) {
      return res.status(400).json({ message: "Invalid property ID." });
    }
    const cleanMsg = String(message || "").trim();
    if (!cleanMsg || cleanMsg.length < 5) {
      return res.status(400).json({ message: "Please include a short message (at least 5 characters)." });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: "Property not found." });
    }
    if (listing.creator.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot send an inquiry to your own property." });
    }

    const inquiry = await Inquiry.create({
      listingId: listing._id,
      senderId: req.user._id,
      hostId: listing.creator,
      subject: String(subject || "Property inquiry").trim().slice(0, 120),
      message: cleanMsg.slice(0, 1500),
    });

    const populated = await inquiry.populate([
      { path: "listingId", select: "title city country listingPhotoPaths price" },
      { path: "senderId", select: PUBLIC_USER_SELECT },
      { path: "hostId", select: PUBLIC_USER_SELECT },
    ]);

    return res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

/* HOST REPLY TO INQUIRY */
router.patch("/:inquiryId/reply", verifyToken, async (req, res, next) => {
  try {
    const { inquiryId } = req.params;
    if (!isValidObjectId(inquiryId)) {
      return res.status(400).json({ message: "Invalid inquiry ID." });
    }
    const reply = String(req.body.reply || "").trim();
    if (!reply) {
      return res.status(400).json({ message: "Reply message cannot be empty." });
    }

    const inquiry = await Inquiry.findById(inquiryId);
    if (!inquiry) {
      return res.status(404).json({ message: "Inquiry not found." });
    }
    if (
      inquiry.hostId.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Only the property owner can reply to this inquiry." });
    }

    inquiry.reply = reply.slice(0, 1500);
    inquiry.status = "replied";
    inquiry.repliedAt = new Date();
    await inquiry.save();

    const populated = await inquiry.populate([
      { path: "listingId", select: "title city country listingPhotoPaths price" },
      { path: "senderId", select: PUBLIC_USER_SELECT },
      { path: "hostId", select: PUBLIC_USER_SELECT },
    ]);

    return res.status(200).json(populated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
