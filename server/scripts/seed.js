/**
 * Idempotent seed script for Dream Nest's dedicated MongoDB database ("Dream_Nest").
 * Safe to re-run: checks existing records by email / title before inserting.
 * Never deletes or resets existing data. Never touches any other database.
 */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Listing = require("../models/Listing");
const Booking = require("../models/Booking");
const Inquiry = require("../models/Inquiry");

const MONGO_URI = process.env.MONGO_URL || process.env.MONGO_URI;
const DB_NAME = process.env.DB_NAME || "Dream_Nest";

if (!MONGO_URI) {
  console.error("Missing MONGO_URI / MONGO_URL in server/.env");
  process.exit(1);
}

const SEED_USERS = [
  {
    firstName: "Maya",
    lastName: "Linwood",
    email: "maya.host@dreamnest.dev",
    password: "DreamHost2026!",
    role: "host",
    location: "Lisbon, Portugal",
    bio: "Residential architect curating sunlit coastal villas, timber retreats, and calm urban apartments for extended stays.",
    phone: "+351 21 555 0142",
    profileImagePath: "uploads/properties/host-maya.png",
  },
  {
    firstName: "Denny",
    lastName: "Mercer",
    email: "denny.host@dreamnest.dev",
    password: "DreamHost2026!",
    role: "host",
    location: "Portland, Oregon",
    bio: "Design builder focused on quiet Nordic cabins, desert glass pavilions, and restorative family homes.",
    phone: "+1 503 555 0198",
    profileImagePath: "uploads/properties/host-denny.jpg",
  },
  {
    firstName: "Clara",
    lastName: "Bennett",
    email: "clara.guest@dreamnest.dev",
    password: "DreamGuest2026!",
    role: "member",
    location: "Chicago, Illinois",
    bio: "Creative director searching for light-filled places with dedicated desks and scenic outdoor terraces.",
    phone: "+1 312 555 0124",
    profileImagePath: "",
  },
];

const SEED_LISTINGS = [
  {
    hostEmail: "maya.host@dreamnest.dev",
    title: "Casa Solis Limestone Villa",
    category: "Luxury",
    type: "An entire place",
    streetAddress: "14 Estrada das Oliveiras",
    aptSuite: "",
    neighborhood: "Comporta Hills",
    city: "Comporta",
    province: "Setúbal",
    country: "Portugal",
    guestCount: 6,
    bedroomCount: 3,
    bedCount: 3,
    bathroomCount: 3,
    areaSqFt: 2850,
    price: 420,
    isFeatured: true,
    highlight: "Golden-hour limestone pavilion with infinity pool",
    highlightDesc: "Frameless bronze-mullioned glazing slides wide to merge the travertine terrace with century-old olive trees.",
    description:
      "Conceived as a quiet study in lime plaster, honed travertine, and low Mediterranean plantings, Casa Solis sits along a gentle hillside outside Comporta. Morning light crosses the lap pool directly into the oak-lined living room and chef's kitchen, while deep recessed eaves keep the three en-suite bedrooms cool all afternoon.",
    amenities: [
      "Wifi",
      "Dedicated workspace",
      "Private patio or Balcony",
      "Outdoor dining area",
      "Garden",
      "Free parking",
      "Air Conditioning",
      "Cooking set",
      "Refrigerator",
      "Washer",
      "Bath tub",
      "Self check-in",
    ],
    lifestyleTags: ["Architectural", "Coastal", "Quiet", "Remote Work", "Wellness"],
    nearbyHighlights: [
      "12 min drive to Praia da Comporta dunes",
      "Local ceramic studios and bakery in Carvalhal village",
      "Rice-paddy cycling routes starting at the gate",
    ],
    listingPhotoPaths: [
      "uploads/properties/villa-olive-grove-exterior.jpg",
      "uploads/properties/pacific-living-pavilion.jpg",
      "uploads/properties/desert-soaking-bath.jpg",
      "uploads/properties/horizon-deck-pool.jpg",
    ],
  },
  {
    hostEmail: "maya.host@dreamnest.dev",
    title: "Mercer Twilight Penthouse",
    category: "Iconic cities",
    type: "An entire place",
    streetAddress: "480 Mercer Avenue",
    aptSuite: "PH 24B",
    neighborhood: "West Waterfront",
    city: "Chicago",
    province: "Illinois",
    country: "United States",
    guestCount: 4,
    bedroomCount: 2,
    bedCount: 2,
    bathroomCount: 2,
    areaSqFt: 1920,
    price: 340,
    isFeatured: true,
    highlight: "Corner skyline lounge wrapped in floor-to-ceiling bronze glass",
    highlightDesc: "White oak herringbone floors, custom plaster paneling, and uninterrupted dusk views across the river district.",
    description:
      "Perched above the waterfront promenade, this two-bedroom corner residence pairs calm European millwork with sweeping evening horizons. The living salon seats six comfortably beside a curved boucle sofa, and a tucked-away study offers fiber Wifi for effortless weekday stays.",
    amenities: [
      "Wifi",
      "Dedicated workspace",
      "Air Conditioning",
      "Heating",
      "Elevator",
      "TV",
      "Washer",
      "Dryer",
      "Cooking set",
      "Refrigerator",
      "Microwave",
      "Free parking",
      "Self check-in",
    ],
    lifestyleTags: ["Architectural", "Remote Work", "Urban", "Long Stay"],
    nearbyHighlights: [
      "3 min walk to the Riverwalk and coffee roasters",
      "Contemporary art galleries two blocks west",
      "Direct transit access to downtown studios",
    ],
    listingPhotoPaths: [
      "uploads/properties/penthouse-twilight-living.jpg",
      "uploads/properties/ocean-suite-bedroom.jpg",
      "uploads/properties/desert-soaking-bath.jpg",
    ],
  },
  {
    hostEmail: "denny.host@dreamnest.dev",
    title: "Birch Alcove Daylight Studio",
    category: "Iconic cities",
    type: "An entire place",
    streetAddress: "82 Bredgade",
    aptSuite: "Apt 4L",
    neighborhood: "Frederiksstaden",
    city: "Copenhagen",
    province: "Capital Region",
    country: "Denmark",
    guestCount: 2,
    bedroomCount: 0,
    bedCount: 1,
    bathroomCount: 1,
    areaSqFt: 590,
    price: 165,
    isFeatured: true,
    highlight: "Bespoke birch-plywood sleeping nook drenched in morning sun",
    highlightDesc: "Tall casement windows trace leafy courtyard shadows across pale limewashed walls all day.",
    description:
      "Minimal without ever feeling sparse, Birch Alcove distills Scandinavian apartment living into tactile plywood joinery, oatmeal linen, and quiet proportions. Perfect for solo creatives or couples seeking a calm base steps from neighborhood bakeries, design shops, and harbor baths.",
    amenities: [
      "Wifi",
      "Dedicated workspace",
      "Heating",
      "Cooking set",
      "Refrigerator",
      "Iron",
      "Hangers",
      "Personal care products",
      "Self check-in",
      "Private patio or Balcony",
    ],
    lifestyleTags: ["Minimalist", "Remote Work", "Urban", "Solo"],
    nearbyHighlights: [
      "5 min bike ride to Nyhavn and the harbor bath",
      "Independent bookshops and sourdough cafés downstairs",
      "Quiet inner courtyard for reading",
    ],
    listingPhotoPaths: [
      "uploads/properties/scandinavian-studio-daybed.jpg",
      "uploads/properties/desert-soaking-bath.jpg",
    ],
  },
  {
    hostEmail: "denny.host@dreamnest.dev",
    title: "Cedar Courtyard Family Residence",
    category: "Countryside",
    type: "An entire place",
    streetAddress: "219 Laurelhurst Way",
    aptSuite: "",
    neighborhood: "Laurelhurst",
    city: "Portland",
    province: "Oregon",
    country: "United States",
    guestCount: 8,
    bedroomCount: 4,
    bedCount: 5,
    bathroomCount: 3,
    areaSqFt: 3180,
    price: 295,
    isFeatured: true,
    highlight: "Warm cedar-and-stucco home wrapping a private maple garden",
    highlightDesc: "Wide sliding doors connect the sunlit dining room directly to concrete garden terraces.",
    description:
      "Designed for multi-generational gatherings and slow family weekends, this two-story cedar home balances clean contemporary architecture with everyday comfort. Enjoy four quiet bedrooms, a stocked open kitchen, private driveway parking, and a sheltered courtyard framed by ornamental grasses.",
    amenities: [
      "Wifi",
      "Dedicated workspace",
      "Free parking",
      "Garden",
      "Private patio or Balcony",
      "Outdoor dining area",
      "Barbecue grill",
      "Cooking set",
      "Refrigerator",
      "Washer",
      "Dryer",
      "Heating",
      "Air Conditioning",
      "Pet allowed",
      "Self check-in",
    ],
    lifestyleTags: ["Family", "Architectural", "Quiet", "Pet-Friendly"],
    nearbyHighlights: [
      "4 min walk to Laurelhurst Park duck pond and trails",
      "Neighborhood farmers market every Saturday morning",
      "Easy 20 min drive to Columbia River Gorge viewpoints",
    ],
    listingPhotoPaths: [
      "uploads/properties/cedar-family-home-exterior.jpg",
      "uploads/properties/pacific-living-pavilion.jpg",
      "uploads/properties/ebonized-timber-barn.jpg",
    ],
  },
  {
    hostEmail: "maya.host@dreamnest.dev",
    title: "Horizon Cliffside Infinity Villa",
    category: "Amazing Pools",
    type: "An entire place",
    streetAddress: "9 Clifton Ridge Road",
    aptSuite: "",
    neighborhood: "Bantry Cliffs",
    city: "Cape Town",
    province: "Western Cape",
    country: "South Africa",
    guestCount: 6,
    bedroomCount: 3,
    bedCount: 3,
    bathroomCount: 4,
    areaSqFt: 3840,
    price: 680,
    isFeatured: true,
    highlight: "Cantilevered concrete terrace suspended above the Atlantic",
    highlightDesc: "Glass-walled living pavilions wrap around a dusk-lit infinity pool overlooking sweeping ocean cliffs.",
    description:
      "Carved into the granite ridge above the Atlantic, Horizon Villa rewards unhurried evenings watching the tide change from a heated stone terrace. Every suite faces the water through recessed sliding panels, complemented by sheltered outdoor lounging and curated contemporary art.",
    amenities: [
      "Wifi",
      "Private patio or Balcony",
      "Outdoor dining area",
      "Air Conditioning",
      "Heating",
      "Bath tub",
      "Outdoor shower",
      "Cooking set",
      "Refrigerator",
      "TV",
      "Free parking",
      "Security cameras",
      "First Aid",
    ],
    lifestyleTags: ["Architectural", "Coastal", "Wellness", "Statement"],
    nearbyHighlights: [
      "Private staircase path down to quiet tidal coves",
      "10 min to Clifton beaches and seaside cafés",
      "Lion's Head sunrise trailhead nearby",
    ],
    listingPhotoPaths: [
      "uploads/properties/cliffside-infinity-villa.jpg",
      "uploads/properties/cliffside-hearth-bedroom.jpg",
      "uploads/properties/coastal-colonnade-terrace.jpg",
    ],
  },
  {
    hostEmail: "maya.host@dreamnest.dev",
    title: "Monolith Stacked Hill House",
    category: "Luxury",
    type: "An entire place",
    streetAddress: "77 Mirador Terrace",
    aptSuite: "",
    neighborhood: "Sierra Blanca",
    city: "Mallorca",
    province: "Balearic Islands",
    country: "Spain",
    guestCount: 6,
    bedroomCount: 3,
    bedCount: 3,
    bathroomCount: 3,
    areaSqFt: 2620,
    price: 460,
    highlight: "Sculptural white-plaster volumes framing twilight mountain views",
    highlightDesc: "Oversized picture windows turn every bedroom into a lantern over the timber pool deck.",
    description:
      "An architectural study in stacked light boxes, Monolith Hill House anchors itself against rugged coastal stone with a continuous wrap-around hardwood deck. Inside, warm indirect lighting, minimal plaster joinery, and quiet acoustics create a tranquil Mediterranean sanctuary.",
    amenities: [
      "Wifi",
      "Dedicated workspace",
      "Private patio or Balcony",
      "Garden",
      "Air Conditioning",
      "Heating",
      "Cooking set",
      "Refrigerator",
      "Free parking",
      "Self check-in",
    ],
    lifestyleTags: ["Architectural", "Quiet", "Coastal"],
    nearbyHighlights: [
      "15 min drive to Tramuntana ridge hiking trails",
      "Vineyard tastings and olive mills in the valley",
      "Short drive to Palma's old-town courtyards",
    ],
    listingPhotoPaths: [
      "uploads/properties/monolith-hill-residence.webp",
      "uploads/properties/pacific-living-pavilion.jpg",
      "uploads/properties/horizon-deck-pool.jpg",
    ],
  },
  {
    hostEmail: "maya.host@dreamnest.dev",
    title: "Driftwood Ocean Deck House",
    category: "Beachfront",
    type: "An entire place",
    streetAddress: "24410 Pacific Bluff",
    aptSuite: "",
    neighborhood: "Malibu Cove",
    city: "Malibu",
    province: "California",
    country: "United States",
    guestCount: 4,
    bedroomCount: 2,
    bedCount: 2,
    bathroomCount: 2,
    areaSqFt: 1740,
    price: 390,
    highlight: "Teak sun deck suspended directly above breaking Pacific surf",
    highlightDesc: "Three glass walls retract completely onto a private oceanfront boardwalk with lounging chairs.",
    description:
      "Fall asleep to steady surf in this serene beachfront retreat. Featuring a cedar-lined living room that opens straight onto the coastline, a crisp open kitchen, and a quiet ocean-facing primary bedroom, Driftwood is built for salt air and barefoot mornings.",
    amenities: [
      "Wifi",
      "Private patio or Balcony",
      "Outdoor dining area",
      "Outdoor shower",
      "Cooking set",
      "Refrigerator",
      "Air Conditioning",
      "Free parking",
      "TV",
      "Self check-in",
    ],
    lifestyleTags: ["Coastal", "Wellness", "Quiet"],
    nearbyHighlights: [
      "Direct stair access to a sandy swimming cove",
      "Coastal farm stands and seafood shacks 5 min north",
      "Golden-hour bluff trails right across the highway",
    ],
    listingPhotoPaths: [
      "uploads/properties/wavefront-teak-deck.jpg",
      "uploads/properties/pacific-living-pavilion.jpg",
      "uploads/properties/ocean-suite-bedroom.jpg",
      "uploads/properties/coastal-colonnade-terrace.jpg",
    ],
  },
  {
    hostEmail: "denny.host@dreamnest.dev",
    title: "High Desert Glass Pavilion",
    category: "Desert",
    type: "An entire place",
    streetAddress: "618 Yucca Mesa Trail",
    aptSuite: "",
    neighborhood: "Wonder Valley",
    city: "Joshua Tree",
    province: "California",
    country: "United States",
    guestCount: 4,
    bedroomCount: 2,
    bedCount: 2,
    bathroomCount: 2,
    areaSqFt: 1580,
    price: 260,
    highlight: "Solar-powered mid-century glass house under desert starlight",
    highlightDesc: "360-degree desert horizons, perforated shadow screens, and a freestanding tub facing the boulders.",
    description:
      "Set across five quiet acres of high-desert scrub and granite boulders, this steel-and-glass pavilion glows like a jewel box at dusk. Powered by rooftop solar panels and outfitted with a wood-burning stove, soaking tub, and shaded lounge terrace for uninterrupted stargazing.",
    amenities: [
      "Wifi",
      "Dedicated workspace",
      "Bath tub",
      "Camp fire",
      "Private patio or Balcony",
      "Free parking",
      "Air Conditioning",
      "Heating",
      "Cooking set",
      "Refrigerator",
      "Pet allowed",
      "Self check-in",
    ],
    lifestyleTags: ["Architectural", "Quiet", "Remote Work", "Pet-Friendly"],
    nearbyHighlights: [
      "14 min to Joshua Tree National Park West Entrance",
      "Dark-sky certified stargazing right off the patio",
      "Local desert vintage shops and cafés in Yucca Valley",
    ],
    listingPhotoPaths: [
      "uploads/properties/high-desert-glass-house.webp",
      "uploads/properties/desert-soaking-bath.jpg",
      "uploads/properties/cliffside-hearth-bedroom.jpg",
    ],
  },
  {
    hostEmail: "denny.host@dreamnest.dev",
    title: "Ebonized Timber Country Barn",
    category: "Barns",
    type: "An entire place",
    streetAddress: "1450 Hollow Creek Lane",
    aptSuite: "",
    neighborhood: "Hudson Highlands",
    city: "Rhinebeck",
    province: "New York",
    country: "United States",
    guestCount: 6,
    bedroomCount: 3,
    bedCount: 4,
    bathroomCount: 2,
    areaSqFt: 2450,
    price: 245,
    highlight: "Restored matte-black timber barn framed by quiet pastureland",
    highlightDesc: "Double-height breezeway doors slide open to connect morning coffee with lush woodland light.",
    description:
      "Thoughtfully reimagined from a historic Hudson Valley outbuilding, this blackened-timber sanctuary mixes soaring industrial volume with tactile country warmth. Ideal for writers, weekend cooks, and families looking to trade city noise for meadow trails.",
    amenities: [
      "Wifi",
      "Dedicated workspace",
      "Free parking",
      "Garden",
      "Barbecue grill",
      "Outdoor dining area",
      "Camp fire",
      "Cooking set",
      "Refrigerator",
      "Washer",
      "Dryer",
      "Heating",
      "Pet allowed",
    ],
    lifestyleTags: ["Family", "Quiet", "Architectural", "Pet-Friendly"],
    nearbyHighlights: [
      "8 min drive to Rhinebeck village farm-to-table dining",
      "Woodland walking loop directly behind the meadow",
      "Weekend antiquing and orchard cideries nearby",
    ],
    listingPhotoPaths: [
      "uploads/properties/ebonized-timber-barn.jpg",
      "uploads/properties/cedar-family-home-exterior.jpg",
      "uploads/properties/sage-ridge-cabin.webp",
    ],
  },
  {
    hostEmail: "denny.host@dreamnest.dev",
    title: "Stillwater Pine A-Frame",
    category: "Lakefront",
    type: "An entire place",
    streetAddress: "308 Birchwood Point",
    aptSuite: "",
    neighborhood: "Whidbey Shore",
    city: "Bellingham",
    province: "Washington",
    country: "United States",
    guestCount: 4,
    bedroomCount: 2,
    bedCount: 2,
    bathroomCount: 1,
    areaSqFt: 1180,
    price: 215,
    highlight: "Expansive cedar lakefront deck shaded by towering evergreens",
    highlightDesc: "Wake to mirror-calm cove water steps from the sliding glass patio doors.",
    description:
      "Tucked beneath coastal firs along a quiet cove, Stillwater A-Frame pairs vintage gabled charm with crisp modern upgrades. Dine outside on the wrap-around timber deck, paddle out at sunrise, and spend afternoons reading under filtered forest light.",
    amenities: [
      "Wifi",
      "Private patio or Balcony",
      "Outdoor dining area",
      "Barbecue grill",
      "Free parking",
      "Heating",
      "Cooking set",
      "Refrigerator",
      "Camp fire",
      "Self check-in",
    ],
    lifestyleTags: ["Quiet", "Wellness", "Nature"],
    nearbyHighlights: [
      "Private shore access for kayaking and swimming",
      "12 min drive to downtown Bellingham coffee shops",
      "Chuckanut Drive scenic overlooks nearby",
    ],
    listingPhotoPaths: [
      "uploads/properties/stillwater-lake-aframe.webp",
      "uploads/properties/swiss-lake-promenade.jpg",
    ],
  },
  {
    hostEmail: "denny.host@dreamnest.dev",
    title: "Alpine Larch Ski Chalet",
    category: "Ski-in/out",
    type: "An entire place",
    streetAddress: "27 Chemin des Mélèzes",
    aptSuite: "",
    neighborhood: "Chamonix Valley",
    city: "Chamonix",
    province: "Auvergne-Rhône-Alpes",
    country: "France",
    guestCount: 6,
    bedroomCount: 3,
    bedCount: 4,
    bathroomCount: 2,
    areaSqFt: 2080,
    price: 380,
    highlight: "Pale-larch Nordic chalet framed by deep snow and alpine peaks",
    highlightDesc: "Skylight attic bedroom, warm timber louvers, and immediate trail access after fresh snowfall.",
    description:
      "Crafted with untreated European larch and triple-glazed panoramic slits, this contemporary chalet feels effortless in every season. Return from morning runs to radiant floor heating, a stocked kitchen built for fondue evenings, and quiet views across spruce ridges.",
    amenities: [
      "Wifi",
      "Heating",
      "Dedicated workspace",
      "Washer",
      "Dryer",
      "Cooking set",
      "Refrigerator",
      "Free parking",
      "Bath tub",
      "Self check-in",
      "Fire extinguisher",
      "First Aid",
    ],
    lifestyleTags: ["Family", "Architectural", "Winter"],
    nearbyHighlights: [
      "6 min shuttle to Brévent-Flégère lift station",
      "Cross-country ski loop begins across the meadow",
      "Alpine bakeries and wine bars in Chamonix town",
    ],
    listingPhotoPaths: [
      "uploads/properties/alpine-larch-chalet.jpg",
      "uploads/properties/cliffside-hearth-bedroom.jpg",
      "uploads/properties/swiss-lake-promenade.jpg",
    ],
  },
  {
    hostEmail: "maya.host@dreamnest.dev",
    title: "Red Rock Canyon Glass Cabin",
    category: "Desert",
    type: "An entire place",
    streetAddress: "88 Kolob Overlook",
    aptSuite: "",
    neighborhood: "Virgin Mesa",
    city: "Springdale",
    province: "Utah",
    country: "United States",
    guestCount: 2,
    bedroomCount: 1,
    bedCount: 1,
    bathroomCount: 1,
    areaSqFt: 820,
    price: 230,
    highlight: "Triangular glass A-frame facing sunlit sandstone cliffs",
    highlightDesc: "Uninterrupted canyon views straight from bed plus a tiered private viewing deck.",
    description:
      "Designed for travelers who want sunrise right across their pillow, this intimate canyon sanctuary pairs an all-glass gable wall with warm timber framing and a sheltered outdoor seating platform. Step onto the deck at twilight as the sandstone walls shift from gold to deep rose.",
    amenities: [
      "Wifi",
      "Private patio or Balcony",
      "Air Conditioning",
      "Heating",
      "Free parking",
      "Cooking set",
      "Refrigerator",
      "Self check-in",
    ],
    lifestyleTags: ["Quiet", "Architectural", "Nature", "Solo"],
    nearbyHighlights: [
      "10 min to Zion National Park Visitor Center",
      "Sunrise photography trail 300 yards north",
      "Independent galleries and espresso bar in Springdale",
    ],
    listingPhotoPaths: [
      "uploads/properties/redrock-canyon-aframe.jpg",
      "uploads/properties/desert-soaking-bath.jpg",
    ],
  },
];

async function runSeed() {
  await mongoose.connect(MONGO_URI, {
    dbName: DB_NAME,
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`[seed] Connected to "${DB_NAME}"`);

  // 1. Ensure demo users exist
  const userMap = new Map();
  for (const data of SEED_USERS) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      const salt = await bcrypt.genSalt(12);
      const hashedPassword = await bcrypt.hash(data.password, salt);
      user = await User.create({
        ...data,
        password: hashedPassword,
      });
      console.log(`[seed] Created user: ${data.email}`);
    } else {
      console.log(`[seed] Existing user kept: ${data.email}`);
    }
    userMap.set(data.email, user);
  }

  // 2. Ensure listings exist
  const listingMap = new Map();
  for (const item of SEED_LISTINGS) {
    const creator = userMap.get(item.hostEmail);
    let listing = await Listing.findOne({ title: item.title });
    if (!listing) {
      const { hostEmail, ...fields } = item;
      listing = await Listing.create({
        ...fields,
        creator: creator._id,
        isAvailable: true,
      });
      console.log(`[seed] Created listing: ${item.title}`);
    } else {
      console.log(`[seed] Existing listing kept: ${item.title}`);
    }
    listingMap.set(item.title, listing);
  }

  // 3. Give demo guest a couple saved properties and a starter collection (only if empty)
  const guest = userMap.get("clara.guest@dreamnest.dev");
  const casaSolis = listingMap.get("Casa Solis Limestone Villa");
  const birchAlcove = listingMap.get("Birch Alcove Daylight Studio");
  const desertHouse = listingMap.get("High Desert Glass Pavilion");

  if (guest && (!guest.wishList || guest.wishList.length === 0) && casaSolis && birchAlcove) {
    guest.wishList = [casaSolis._id, birchAlcove._id, desertHouse._id].filter(Boolean);
    guest.collections = [
      {
        name: "Autumn Workcation",
        description: "Calm places with dedicated workspaces and natural daylight.",
        listings: [birchAlcove._id, desertHouse._id].filter(Boolean),
      },
    ];
    guest.markModified("wishList");
    await guest.save();
    console.log("[seed] Populated demo guest wishlist & collection.");
  }

  // 4. Seed sample bookings (only if none exist yet for guest)
  if (guest && casaSolis && birchAlcove) {
    const existingBookings = await Booking.countDocuments();
    if (existingBookings === 0) {
      const addDays = (base, days) => {
        const d = new Date(base);
        d.setUTCDate(d.getUTCDate() + days);
        return d;
      };
      const fmt = (d) => d.toISOString().slice(0, 10);
      const now = new Date();
      const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

      const b1Start = addDays(todayUtc, 14);
      const b1End = addDays(todayUtc, 18);
      const b2Start = addDays(todayUtc, 28);
      const b2End = addDays(todayUtc, 31);

      await Booking.create([
        {
          customerId: guest._id,
          hostId: casaSolis.creator,
          listingId: casaSolis._id,
          startDate: fmt(b1Start),
          endDate: fmt(b1End),
          startDateObj: b1Start,
          endDateObj: b1End,
          nights: 4,
          guests: 2,
          nightlyPrice: casaSolis.price,
          totalPrice: casaSolis.price * 4,
          status: "pending",
          message: "Looking forward to a quiet architectural retreat in Comporta!",
        },
        {
          customerId: guest._id,
          hostId: birchAlcove.creator,
          listingId: birchAlcove._id,
          startDate: fmt(b2Start),
          endDate: fmt(b2End),
          startDateObj: b2Start,
          endDateObj: b2End,
          nights: 3,
          guests: 1,
          nightlyPrice: birchAlcove.price,
          totalPrice: birchAlcove.price * 3,
          status: "accepted",
          message: "Traveling solo for a design studio workshop nearby.",
          hostNote: "Excited to welcome you — self check-in instructions will arrive 48 hours prior.",
        },
      ]);
      console.log("[seed] Created 2 sample bookings.");
    }
  }

  // 5. Seed 1 sample inquiry if empty
  if (guest && desertHouse) {
    const existingInq = await Inquiry.countDocuments();
    if (existingInq === 0) {
      await Inquiry.create({
        listingId: desertHouse._id,
        senderId: guest._id,
        hostId: desertHouse.creator,
        subject: "Workspace Wifi speed",
        message: "Hi Denny! Is the Wifi fast enough for daily video calls during a two-week remote work stay?",
        status: "open",
      });
      console.log("[seed] Created 1 sample host inquiry.");
    }
  }

  const totalListings = await Listing.countDocuments();
  console.log(`[seed] Done. Total listings in "${DB_NAME}": ${totalListings}`);
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error("[seed] Failed:", err);
  process.exit(1);
});
