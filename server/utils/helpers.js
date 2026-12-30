const mongoose = require("mongoose");

const PUBLIC_USER_SELECT =
  "firstName lastName profileImagePath bio location role createdAt";

function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

function escapeRegex(value = "") {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeAssetPath(rawPath = "") {
  if (!rawPath || typeof rawPath !== "string") return "";
  const normalized = rawPath.replace(/\\/g, "/");
  const stripped = normalized.replace(/^\/?public\//, "").replace(/^\/+/, "");
  return stripped;
}

function normalizeAmenities(raw) {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : [raw];
  const result = [];
  for (const item of items) {
    if (typeof item !== "string") continue;
    // Handle legacy comma-joined FormData strings as well as JSON arrays
    if (item.trim().startsWith("[")) {
      try {
        const parsed = JSON.parse(item);
        if (Array.isArray(parsed)) {
          for (const p of parsed) {
            if (typeof p === "string" && p.trim()) result.push(p.trim());
          }
          continue;
        }
      } catch {
        // fall through to comma split
      }
    }
    for (const part of item.split(",")) {
      const cleaned = part.trim();
      if (cleaned) result.push(cleaned);
    }
  }
  return [...new Set(result)];
}

function normalizeStringList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((s) => String(s || "").trim()).filter(Boolean))];
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return [...new Set(parsed.map((s) => String(s || "").trim()).filter(Boolean))];
        }
      } catch {
        // fallback below
      }
    }
    return [...new Set(trimmed.split(/\n|,/).map((s) => s.trim()).filter(Boolean))];
  }
  return [];
}

function parseIsoDay(input) {
  if (!input) return null;
  if (input instanceof Date && !Number.isNaN(input.getTime())) {
    return new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
  }
  const str = String(input).trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const fallback = new Date(str);
  if (Number.isNaN(fallback.getTime())) return null;
  return new Date(Date.UTC(fallback.getFullYear(), fallback.getMonth(), fallback.getDate()));
}

function toIsoDateString(dateObj) {
  const y = dateObj.getUTCFullYear();
  const m = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function extractWishlistIds(wishList = []) {
  const ids = [];
  for (const item of wishList || []) {
    if (!item) continue;
    if (typeof item === "string" && isValidObjectId(item)) {
      ids.push(item);
    } else if (item._id && isValidObjectId(String(item._id))) {
      ids.push(String(item._id));
    } else if (typeof item.toString === "function") {
      const s = item.toString();
      if (isValidObjectId(s)) ids.push(s);
    }
  }
  return [...new Set(ids)];
}

module.exports = {
  PUBLIC_USER_SELECT,
  isValidObjectId,
  escapeRegex,
  normalizeAssetPath,
  normalizeAmenities,
  normalizeStringList,
  parseIsoDay,
  toIsoDateString,
  extractWishlistIds,
};
