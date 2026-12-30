import {
  Globe,
  Waves,
  Wind,
  Building2,
  Trees,
  Droplets,
  Palmtree,
  Sailboat,
  Snowflake,
  Castle,
  Mountain,
  Tent,
  Sparkles,
  Sun,
  Warehouse,
  Gem,
  Home,
  DoorOpen,
  Users,
  Bath,
  Shirt,
  Tv,
  Laptop,
  Thermometer,
  ShieldCheck,
  Flame,
  Wifi,
  UtensilsCrossed,
  Refrigerator,
  Microwave,
  SunMedium,
  Car,
  KeyRound,
  PawPrint,
  Trees as GardenIcon,
  ShowerHead,
  Coffee,
  AirVent,
} from "lucide-react";

export const categories = [
  { label: "All", icon: Globe, description: "Browse the complete Dream Nest archive." },
  { label: "Luxury", icon: Gem, img: "/assets/lux_cat.jpg", description: "Architectural residences and flagship villas." },
  { label: "Iconic cities", icon: Building2, img: "/assets/modern_cat.webp", description: "Design-forward apartments, lofts, and penthouses." },
  { label: "Beachfront", icon: Waves, img: "/assets/beach_cat.jpg", description: "Ocean terraces and sunlit coastal homes." },
  { label: "Amazing Pools", icon: Droplets, img: "/assets/pool_cat.jpg", description: "Infinity edges and serene courtyard pools." },
  { label: "Countryside", icon: Trees, img: "/assets/countryside_cat.webp", description: "Pastoral homes wrapped in quiet greenery." },
  { label: "Desert", icon: Sun, img: "/assets/desert_cat.webp", description: "Mid-century glass pavilions under open skies." },
  { label: "Lakefront", icon: Sailboat, img: "/assets/lake_cat.webp", description: "Mirror-calm shores and cedar timber decks." },
  { label: "Ski-in/out", icon: Mountain, img: "/assets/skiing_cat.jpg", description: "Alpine sanctuaries steps from winter trails." },
  { label: "Barns", icon: Warehouse, img: "/assets/barn_cat.jpg", description: "Reimagined timber barns with soaring volume." },
  { label: "Islands", icon: Palmtree, img: "/assets/island_cat.webp", description: "Secluded cays surrounded by clear lagoons." },
  { label: "Arctic", icon: Snowflake, img: "/assets/arctic_cat.webp", description: "Northern cabins designed for aurora nights." },
  { label: "Windmills", icon: Wind, img: "/assets/windmill_cat.webp", description: "Historic restorations with sweeping views." },
  { label: "Castles", icon: Castle, img: "/assets/castle_cat.webp", description: "Heritage estates rich in stone craftsmanship." },
  { label: "Camping", icon: Tent, img: "/assets/camping_cat.jpg", description: "Elevated outdoor retreats close to nature." },
];

export const propertyTypes = [
  {
    name: "An entire place",
    description: "Private access to the full residence, kitchen, and outdoor grounds.",
    icon: Home,
  },
  {
    name: "Room(s)",
    description: "A private suite or bedroom inside an architect-curated home.",
    icon: DoorOpen,
  },
  {
    name: "A Shared Room",
    description: "A collaborative studio or common living space shared with others.",
    icon: Users,
  },
];

export const facilities = [
  { name: "Wifi", icon: Wifi, group: "Work & Tech" },
  { name: "Dedicated workspace", icon: Laptop, group: "Work & Tech" },
  { name: "TV", icon: Tv, group: "Work & Tech" },
  { name: "Private patio or Balcony", icon: SunMedium, group: "Outdoors" },
  { name: "Outdoor dining area", icon: UtensilsCrossed, group: "Outdoors" },
  { name: "Garden", icon: GardenIcon, group: "Outdoors" },
  { name: "Barbecue grill", icon: Flame, group: "Outdoors" },
  { name: "Camp fire", icon: Flame, group: "Outdoors" },
  { name: "Outdoor shower", icon: ShowerHead, group: "Outdoors" },
  { name: "Cooking set", icon: UtensilsCrossed, group: "Kitchen & Dining" },
  { name: "Refrigerator", icon: Refrigerator, group: "Kitchen & Dining" },
  { name: "Microwave", icon: Microwave, group: "Kitchen & Dining" },
  { name: "Stove", icon: Coffee, group: "Kitchen & Dining" },
  { name: "Bath tub", icon: Bath, group: "Comfort" },
  { name: "Air Conditioning", icon: AirVent, group: "Comfort" },
  { name: "Heating", icon: Thermometer, group: "Comfort" },
  { name: "Washer", icon: Shirt, group: "Comfort" },
  { name: "Dryer", icon: Shirt, group: "Comfort" },
  { name: "Iron", icon: Shirt, group: "Comfort" },
  { name: "Hangers", icon: Shirt, group: "Comfort" },
  { name: "Personal care products", icon: Sparkles, group: "Comfort" },
  { name: "Free parking", icon: Car, group: "Access & Safety" },
  { name: "Self check-in", icon: KeyRound, group: "Access & Safety" },
  { name: "Pet allowed", icon: PawPrint, group: "Access & Safety" },
  { name: "Security cameras", icon: ShieldCheck, group: "Access & Safety" },
  { name: "Fire extinguisher", icon: ShieldCheck, group: "Access & Safety" },
  { name: "First Aid", icon: ShieldCheck, group: "Access & Safety" },
];

export const lifestyleTagOptions = [
  "Architectural",
  "Remote Work",
  "Quiet",
  "Coastal",
  "Family",
  "Wellness",
  "Urban",
  "Minimalist",
  "Nature",
  "Pet-Friendly",
  "Long Stay",
  "Solo",
];

export function getCategoryMeta(label) {
  return categories.find((c) => c.label.toLowerCase() === String(label || "").toLowerCase()) || categories[0];
}

export function getFacilityIcon(name) {
  const clean = String(name || "").trim().toLowerCase();
  const match = facilities.find((f) => f.name.toLowerCase() === clean);
  return match?.icon || Sparkles;
}
