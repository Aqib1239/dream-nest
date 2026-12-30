export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3001"
).replace(/\/+$/, "");

export const FALLBACK_IMAGE = "/assets/editorial/fallback-property.jpg";

export function getAssetUrl(rawPath, fallback = FALLBACK_IMAGE) {
  if (!rawPath || typeof rawPath !== "string") return fallback;
  if (/^https?:\/\//i.test(rawPath) || rawPath.startsWith("data:") || rawPath.startsWith("blob:")) {
    return rawPath;
  }
  const normalized = rawPath.replace(/\\/g, "/").replace(/^\/?public\//, "").replace(/^\/+/, "");
  if (normalized.startsWith("assets/")) return `/${normalized}`;
  return `${API_BASE_URL}/${normalized}`;
}

export async function apiRequest(path, { method = "GET", body, token, isFormData = false, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }
  if (body && !isFormData && !reqHeaders["Content-Type"]) {
    reqHeaders["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: reqHeaders,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      (data && typeof data === "object" && data.message) ||
      (typeof data === "string" && data) ||
      `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export function formatCurrency(amount) {
  const n = Number(amount || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatDateShort(dateStr) {
  if (!dateStr) return "—";
  const dt = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function normalizeAmenitiesList(amenities) {
  if (!amenities) return [];
  if (Array.isArray(amenities)) {
    const out = [];
    for (const item of amenities) {
      if (typeof item !== "string") continue;
      item.split(",").forEach((part) => {
        const clean = part.trim();
        if (clean) out.push(clean);
      });
    }
    return [...new Set(out)];
  }
  if (typeof amenities === "string") {
    return [...new Set(amenities.split(",").map((s) => s.trim()).filter(Boolean))];
  }
  return [];
}

export function getInitials(firstName = "", lastName = "") {
  const f = (firstName || "").trim()[0] || "";
  const l = (lastName || "").trim()[0] || "";
  return `${f}${l}`.toUpperCase() || "DN";
}

export function isSavedInList(wishList = [], listingId) {
  return (wishList || []).some((item) => {
    if (!item) return false;
    if (typeof item === "string") return item === listingId;
    return item._id === listingId;
  });
}

export function toIsoDay(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
