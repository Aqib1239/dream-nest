const mongoose = require("mongoose");

const ListingSchema = new mongoose.Schema(
  {
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    streetAddress: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    aptSuite: {
      type: String,
      default: "",
      trim: true,
      maxlength: 80,
    },
    neighborhood: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      index: true,
      maxlength: 80,
    },
    province: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    country: {
      type: String,
      required: true,
      trim: true,
      index: true,
      maxlength: 80,
    },
    guestCount: {
      type: Number,
      required: true,
      min: 1,
      max: 30,
    },
    bedroomCount: {
      type: Number,
      required: true,
      min: 0,
      max: 20,
    },
    bedCount: {
      type: Number,
      required: true,
      min: 1,
      max: 40,
    },
    bathroomCount: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    areaSqFt: {
      type: Number,
      default: null,
      min: 100,
      max: 50000,
    },
    amenities: {
      type: [String],
      default: [],
    },
    listingPhotoPaths: {
      type: [String],
      default: [],
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2500,
    },
    highlight: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    highlightDesc: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    price: {
      type: Number,
      required: true,
      min: 1,
      max: 100000,
      index: true,
    },
    lifestyleTags: {
      type: [String],
      default: [],
      index: true,
    },
    nearbyHighlights: {
      type: [String],
      default: [],
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

ListingSchema.index({ isAvailable: 1, category: 1, price: 1 });
ListingSchema.index({ createdAt: -1 });
ListingSchema.index({
  title: "text",
  description: "text",
  city: "text",
  province: "text",
  country: "text",
  category: "text",
  neighborhood: "text",
  highlight: "text",
});

const Listing = mongoose.model("Listing", ListingSchema);
module.exports = Listing;
