const router = require("express").Router();
const Listing = require("../models/Listing");
const { PUBLIC_USER_SELECT } = require("../utils/helpers");

const NUMBER_WORDS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  studio: 0,
};

const AMENITY_SYNONYMS = [
  { label: "Private patio or Balcony", terms: ["balcony", "patio", "terrace", "deck", "veranda", "rooftop"] },
  { label: "Free parking", terms: ["parking", "garage", "driveway", "car"] },
  { label: "Dedicated workspace", terms: ["workspace", "work", "office", "desk", "remote"] },
  { label: "Wifi", terms: ["wifi", "wi-fi", "internet", "broadband"] },
  { label: "Air Conditioning", terms: ["air conditioning", "ac", "a/c", "cooling"] },
  { label: "Heating", terms: ["heating", "heater", "fireplace", "warm"] },
  { label: "Bath tub", terms: ["bath tub", "bathtub", "tub", "soaking"] },
  { label: "Garden", terms: ["garden", "yard", "courtyard", "lawn", "olive"] },
  { label: "Cooking set", terms: ["kitchen", "cooking", "chef", "cook"] },
  { label: "Outdoor dining area", terms: ["outdoor dining", "al fresco", "dining outside"] },
  { label: "Washer", terms: ["washer", "laundry", "washing machine"] },
  { label: "Dryer", terms: ["dryer"] },
  { label: "Pet allowed", terms: ["pet", "dog", "cat", "pets"] },
  { label: "Self check-in", terms: ["self check-in", "self checkin", "keyless"] },
  { label: "Camp fire", terms: ["firepit", "campfire", "camp fire"] },
  { label: "Barbecue grill", terms: ["bbq", "barbecue", "grill"] },
  { label: "Outdoor shower", terms: ["outdoor shower"] },
  { label: "TV", terms: ["tv", "television", "netflix"] },
];

const CATEGORY_SYNONYMS = [
  { label: "Beachfront", terms: ["beach", "beachfront", "ocean", "sea", "coast", "coastal", "shore"] },
  { label: "Lakefront", terms: ["lake", "lakefront", "waterfront", "fjord"] },
  { label: "Luxury", terms: ["luxury", "lux", "penthouse", "villa", "architectural", "upscale", "design"] },
  { label: "Iconic cities", terms: ["city", "urban", "downtown", "skyline", "studio", "apartment", "loft", "penthouse"] },
  { label: "Countryside", terms: ["countryside", "rural", "meadow", "ridge", "farm", "quiet", "nature"] },
  { label: "Amazing Pools", terms: ["pool", "infinity pool", "swim", "plunge"] },
  { label: "Islands", terms: ["island", "cay", "lagoon", "tropical"] },
  { label: "Ski-in/out", terms: ["ski", "snow", "alpine", "chalet", "mountain", "winter"] },
  { label: "Desert", terms: ["desert", "canyon", "arid", "joshua", "red rock", "sedona", "utah"] },
  { label: "Barns", terms: ["barn", "timber barn"] },
  { label: "Arctic", terms: ["arctic", "aurora", "northern lights", "iceland", "norway"] },
];

function parseQuery(rawText, knownLocations) {
  const lower = String(rawText || "").toLowerCase();

  let minBedrooms = null;
  const bedMatch = lower.match(/(\d+|one|two|three|four|five|six|studio)[\s-]*(?:bed(?:room)?s?|br\b)/);
  if (bedMatch) {
    const token = bedMatch[1];
    minBedrooms = NUMBER_WORDS[token] !== undefined ? NUMBER_WORDS[token] : parseInt(token, 10);
  } else if (lower.includes("studio")) {
    minBedrooms = 0;
  }

  let minBathrooms = null;
  const bathMatch = lower.match(/(\d+|one|two|three|four)[\s-]*(?:bath(?:room)?s?|ba\b)/);
  if (bathMatch) {
    const token = bathMatch[1];
    minBathrooms = NUMBER_WORDS[token] !== undefined ? NUMBER_WORDS[token] : parseInt(token, 10);
  }

  let minGuests = null;
  const guestMatch = lower.match(/(?:for|sleeps?|accommodat\w*)\s+(\d+|one|two|three|four|five|six|seven|eight)\b|(\d+)\s*(?:guests?|people|adults|travelers)/);
  if (guestMatch) {
    const token = guestMatch[1] || guestMatch[2];
    minGuests = NUMBER_WORDS[token] !== undefined ? NUMBER_WORDS[token] : parseInt(token, 10);
  } else if (lower.includes("family")) {
    minGuests = 4;
  }

  let maxPrice = null;
  const underMatch = lower.match(/(?:under|below|max|less than|up to|budget(?: of)?|within|<=?)\s*\$?\s*(\d{2,5})/);
  const priceToken = lower.match(/\$\s*(\d{2,5})/);
  if (underMatch) {
    maxPrice = parseInt(underMatch[1], 10);
  } else if (priceToken) {
    maxPrice = parseInt(priceToken[1], 10);
  } else if (/\b(affordable|budget|reasonable|cheap|value)\b/.test(lower)) {
    maxPrice = 280;
  }

  const desiredAmenities = [];
  for (const a of AMENITY_SYNONYMS) {
    if (a.terms.some((t) => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower))) {
      desiredAmenities.push(a.label);
    }
  }

  const desiredCategories = [];
  for (const c of CATEGORY_SYNONYMS) {
    if (c.terms.some((t) => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower))) {
      desiredCategories.push(c.label);
    }
  }

  let preferredType = null;
  if (/\b(entire|whole place|whole home|villa|house|family home|apartment|loft|studio|cabin|chalet)\b/.test(lower)) {
    preferredType = "An entire place";
  } else if (/\b(private room|single room|room only)\b/.test(lower)) {
    preferredType = "Room(s)";
  } else if (/\bshared room\b/.test(lower)) {
    preferredType = "A Shared Room";
  }

  const matchedLocations = knownLocations.filter((loc) =>
    loc && lower.includes(loc.toLowerCase())
  );

  return {
    minBedrooms,
    minBathrooms,
    minGuests,
    maxPrice,
    desiredAmenities,
    desiredCategories,
    preferredType,
    matchedLocations,
  };
}

/* SMART PROPERTY RECOMMENDATION ASSISTANT (GROUNDED 100% IN REAL MONGODB LISTINGS) */
router.post("/recommend", async (req, res, next) => {
  try {
    const query = String(req.body.query || "").trim();
    if (!query || query.length < 3) {
      return res.status(400).json({
        message: "Describe what you are looking for (for example: '2-bedroom home with balcony and parking under $300').",
      });
    }

    const listings = await Listing.find({ isAvailable: true })
      .populate("creator", PUBLIC_USER_SELECT)
      .lean();

    const knownLocations = [
      ...new Set(
        listings.flatMap((l) => [l.city, l.province, l.country, l.neighborhood].filter(Boolean))
      ),
    ];

    const criteria = parseQuery(query, knownLocations);
    const hasCriteria =
      criteria.minBedrooms !== null ||
      criteria.minBathrooms !== null ||
      criteria.minGuests !== null ||
      criteria.maxPrice !== null ||
      criteria.desiredAmenities.length > 0 ||
      criteria.desiredCategories.length > 0 ||
      criteria.matchedLocations.length > 0;

    // Keywords for soft text relevance
    const stopWords = new Set([
      "i", "need", "want", "looking", "for", "a", "an", "the", "with", "and", "or",
      "in", "near", "that", "has", "have", "under", "below", "my", "stay", "place",
      "property", "home", "reasonable", "nice", "good", "great", "find", "me", "some",
    ]);
    const keywords = query
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));

    const scored = listings.map((listing) => {
      let score = 0;
      let maxScore = 0;
      const matchReasons = [];
      const missingNotes = [];

      const amenitySet = new Set((listing.amenities || []).map((a) => a.toLowerCase()));
      const haystack = [
        listing.title,
        listing.description,
        listing.highlight,
        listing.category,
        listing.type,
        listing.city,
        listing.province,
        listing.country,
        listing.neighborhood,
        ...(listing.lifestyleTags || []),
        ...(listing.amenities || []),
      ]
        .join(" ")
        .toLowerCase();

      if (criteria.minBedrooms !== null) {
        maxScore += 25;
        if (criteria.minBedrooms === 0 && listing.bedroomCount <= 1) {
          score += 25;
          matchReasons.push("Studio / compact layout");
        } else if (listing.bedroomCount >= criteria.minBedrooms) {
          score += 25;
          matchReasons.push(`${listing.bedroomCount} bedrooms`);
        } else {
          missingNotes.push(`Has ${listing.bedroomCount} bedroom(s), fewer than requested`);
        }
      }

      if (criteria.minBathrooms !== null) {
        maxScore += 15;
        if (listing.bathroomCount >= criteria.minBathrooms) {
          score += 15;
          matchReasons.push(`${listing.bathroomCount} bathrooms`);
        } else {
          missingNotes.push(`Has ${listing.bathroomCount} bathroom(s)`);
        }
      }

      if (criteria.minGuests !== null) {
        maxScore += 15;
        if (listing.guestCount >= criteria.minGuests) {
          score += 15;
          matchReasons.push(`Sleeps up to ${listing.guestCount}`);
        } else {
          missingNotes.push(`Fits up to ${listing.guestCount} guests`);
        }
      }

      if (criteria.maxPrice !== null) {
        maxScore += 25;
        if (listing.price <= criteria.maxPrice) {
          score += 25;
          matchReasons.push(`$${listing.price}/night (within budget)`);
        } else if (listing.price <= criteria.maxPrice * 1.15) {
          score += 10;
          missingNotes.push(`$${listing.price}/night (slightly above $${criteria.maxPrice})`);
        } else {
          missingNotes.push(`$${listing.price}/night (above $${criteria.maxPrice})`);
        }
      }

      for (const reqAmenity of criteria.desiredAmenities) {
        maxScore += 18;
        if (amenitySet.has(reqAmenity.toLowerCase())) {
          score += 18;
          matchReasons.push(reqAmenity);
        } else {
          missingNotes.push(`Missing: ${reqAmenity}`);
        }
      }

      if (criteria.desiredCategories.length > 0) {
        maxScore += 20;
        if (criteria.desiredCategories.includes(listing.category)) {
          score += 20;
          matchReasons.push(`${listing.category} residence`);
        }
      }

      if (criteria.matchedLocations.length > 0) {
        maxScore += 30;
        const locHit = criteria.matchedLocations.find((loc) =>
          [listing.city, listing.province, listing.country, listing.neighborhood]
            .filter(Boolean)
            .some((field) => field.toLowerCase().includes(loc.toLowerCase()))
        );
        if (locHit) {
          score += 30;
          matchReasons.push(`Located in ${listing.city}, ${listing.country}`);
        }
      }

      if (criteria.preferredType) {
        maxScore += 8;
        if (listing.type === criteria.preferredType) {
          score += 8;
        }
      }

      for (const kw of keywords.slice(0, 6)) {
        if (haystack.includes(kw)) {
          score += 4;
          maxScore += 4;
        }
      }

      const matchPercent = maxScore > 0 ? Math.min(100, Math.round((score / maxScore) * 100)) : 50;
      if (listing.isFeatured) score += 2;

      return {
        listing,
        score,
        matchPercent,
        matchReasons: [...new Set(matchReasons)].slice(0, 5),
        missingNotes: missingNotes.slice(0, 3),
      };
    });

    const ranked = scored
      .sort((a, b) => b.matchPercent - a.matchPercent || b.score - a.score || a.listing.price - b.listing.price)
      .filter((entry) => (hasCriteria ? entry.score > 8 : true))
      .slice(0, 6);

    const summaryParts = [];
    if (criteria.minBedrooms !== null) {
      summaryParts.push(criteria.minBedrooms === 0 ? "studio" : `${criteria.minBedrooms}+ bedrooms`);
    }
    if (criteria.maxPrice !== null) summaryParts.push(`up to $${criteria.maxPrice}/night`);
    if (criteria.desiredAmenities.length) {
      summaryParts.push(criteria.desiredAmenities.join(", "));
    }
    if (criteria.desiredCategories.length) {
      summaryParts.push(criteria.desiredCategories.join(" / "));
    }
    if (criteria.matchedLocations.length) {
      summaryParts.push(`in ${criteria.matchedLocations.join(", ")}`);
    }

    const summary =
      ranked.length > 0
        ? `Matched ${ranked.length} live ${ranked.length === 1 ? "residence" : "residences"} from Dream Nest${
            summaryParts.length ? ` for ${summaryParts.join(" · ")}` : ""
          }.`
        : "No available listings matched those exact constraints yet. Try widening your budget or removing one amenity filter.";

    return res.status(200).json({
      query,
      mode: "smart-search",
      modeLabel: "Live Database Matcher",
      summary,
      parsedCriteria: criteria,
      totalEvaluated: listings.length,
      matches: ranked,
      suggestions:
        ranked.length === 0
          ? [
              "Luxury villa with pool and balcony",
              "Quiet studio with dedicated workspace and wifi",
              "Family home with 3 bedrooms and free parking",
            ]
          : [],
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
