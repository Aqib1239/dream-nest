import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  X,
  RotateCcw,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PropertyCard from "../components/PropertyCard";
import { PropertyGridSkeleton } from "../components/Skeletons";
import { categories, propertyTypes } from "../data";
import { apiRequest } from "../utils/api";

const FILTER_AMENITIES = [
  "Wifi",
  "Dedicated workspace",
  "Private patio or Balcony",
  "Free parking",
  "Garden",
  "Bath tub",
  "Cooking set",
  "Outdoor dining area",
  "Air Conditioning",
  "Heating",
  "Pet allowed",
  "Self check-in",
];

const DiscoverPage = () => {
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = params.search && params.search !== "all" ? params.search : searchParams.get("search") || "";
  const initialCategory = params.category || searchParams.get("category") || "All";

  const [search, setSearch] = useState(initialSearch);
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [category, setCategory] = useState(initialCategory);
  const [type, setType] = useState(searchParams.get("type") || "All");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [bedrooms, setBedrooms] = useState(searchParams.get("bedrooms") || "");
  const [bathrooms, setBathrooms] = useState(searchParams.get("bathrooms") || "");
  const [guests, setGuests] = useState(searchParams.get("guests") || "");
  const [collection, setCollection] = useState(searchParams.get("collection") || "");
  const [selectedAmenities, setSelectedAmenities] = useState(() => {
    const raw = searchParams.get("amenities");
    return raw ? raw.split(",").filter(Boolean) : [];
  });
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);
  const [viewMode, setViewMode] = useState("grid");

  const [result, setResult] = useState({ listings: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Sync if user navigates via route params (/properties/category/:category or /properties/search/:search)
  useEffect(() => {
    if (params.category) setCategory(params.category);
    if (params.search !== undefined) setSearch(params.search === "all" ? "" : params.search);
  }, [params.category, params.search]);

  useEffect(() => {
    let active = true;
    const fetchListings = async () => {
      setLoading(true);
      setError("");
      try {
        const qs = new URLSearchParams();
        qs.set("paginated", "true");
        qs.set("limit", "9");
        qs.set("page", String(page));
        qs.set("sort", sort);
        if (search.trim()) qs.set("search", search.trim());
        if (city.trim()) qs.set("city", city.trim());
        if (category && category !== "All") qs.set("category", category);
        if (type && type !== "All") qs.set("type", type);
        if (minPrice !== "") qs.set("minPrice", minPrice);
        if (maxPrice !== "") qs.set("maxPrice", maxPrice);
        if (bedrooms !== "") qs.set("bedrooms", bedrooms);
        if (bathrooms !== "") qs.set("bathrooms", bathrooms);
        if (guests !== "") qs.set("guests", guests);
        if (collection) qs.set("collection", collection);
        if (selectedAmenities.length) qs.set("amenities", selectedAmenities.join(","));

        const data = await apiRequest(`/properties?${qs.toString()}`);
        if (active) {
          setResult({
            listings: data.listings || [],
            total: data.total || 0,
            page: data.page || 1,
            totalPages: data.totalPages || 1,
          });
        }
      } catch (err) {
        if (active) setError(err.message || "Could not load listings.");
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(fetchListings, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    search,
    city,
    category,
    type,
    minPrice,
    maxPrice,
    bedrooms,
    bathrooms,
    guests,
    collection,
    selectedAmenities,
    sort,
    page,
  ]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (search.trim()) count++;
    if (city.trim()) count++;
    if (category && category !== "All") count++;
    if (type && type !== "All") count++;
    if (minPrice || maxPrice) count++;
    if (bedrooms !== "") count++;
    if (bathrooms !== "") count++;
    if (guests !== "") count++;
    if (collection) count++;
    count += selectedAmenities.length;
    return count;
  }, [search, city, category, type, minPrice, maxPrice, bedrooms, bathrooms, guests, collection, selectedAmenities]);

  const resetFilters = () => {
    setSearch("");
    setCity("");
    setCategory("All");
    setType("All");
    setMinPrice("");
    setMaxPrice("");
    setBedrooms("");
    setBathrooms("");
    setGuests("");
    setCollection("");
    setSelectedAmenities([]);
    setSort("newest");
    setPage(1);
    setSearchParams({});
  };

  const toggleAmenity = (name) => {
    setPage(1);
    setSelectedAmenities((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  };

  const pageHeading = collection
    ? {
        "remote-work": "Remote-Work Sanctuaries",
        "terraces-views": "Slow Mornings & Terraces",
        "family-retreats": "Contemporary Family Homes",
        "architectural-escapes": "Architectural Escapes",
      }[collection] || "Curated Residences"
    : category !== "All"
    ? `${category} Residences`
    : city
    ? `Residences in ${city}`
    : search
    ? `Results for “${search}”`
    : "Discover Residences";

  return (
    <div>
      <Navbar />

      <div className="page-hero-band">
        <div className="container">
          <h1 className="section-title">{pageHeading}</h1>
          <p className="section-subtitle">
            Search across architectural homes, apartments, villas, and retreats by setting, capacity, budget, and amenities.
          </p>

          <div
            className="category-strip"
            style={{ marginTop: 24, paddingBottom: 4 }}
            role="tablist"
            aria-label="Filter by category"
          >
            {categories.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.label}
                  type="button"
                  role="tab"
                  aria-selected={category === c.label}
                  className={`chip ${category === c.label ? "active" : ""}`}
                  onClick={() => {
                    setCategory(c.label);
                    setCollection("");
                    setPage(1);
                  }}
                >
                  <Icon size={15} />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="container discover-layout">
        {/* FILTERS SIDEBAR */}
        <aside className="filter-panel" aria-label="Property filters">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700 }}>
              <SlidersHorizontal size={16} />
              Filters
              {activeFilterCount > 0 && (
                <span className="badge badge-pine tabular">{activeFilterCount}</span>
              )}
            </div>
            {activeFilterCount > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
                <RotateCcw size={13} /> Clear
              </button>
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="filter-search">Keyword</label>
            <div style={{ position: "relative" }}>
              <Search
                size={15}
                style={{
                  position: "absolute",
                  left: 11,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--ink-muted)",
                }}
              />
              <input
                id="filter-search"
                className="input"
                style={{ paddingLeft: 34 }}
                placeholder="Title, feature, vibe…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="filter-city">City or region</label>
            <input
              id="filter-city"
              className="input"
              placeholder="e.g. Comporta, Chicago…"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <div className="filter-group-title">Nightly Price (USD)</div>
            <div className="filter-row-2">
              <input
                type="number"
                min="0"
                className="input"
                placeholder="Min $"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
              />
              <input
                type="number"
                min="0"
                className="input"
                placeholder="Max $"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="filter-type">Space Type</label>
            <select
              id="filter-type"
              className="select"
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
            >
              <option value="All">Any space type</option>
              {propertyTypes.map((pt) => (
                <option key={pt.name} value={pt.name}>
                  {pt.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-row-2">
            <div className="field">
              <label className="field-label" htmlFor="filter-beds">Min Beds</label>
              <select
                id="filter-beds"
                className="select"
                value={bedrooms}
                onChange={(e) => {
                  setBedrooms(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Any</option>
                <option value="0">Studio+</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="filter-baths">Min Baths</label>
              <select
                id="filter-baths"
                className="select"
                value={bathrooms}
                onChange={(e) => {
                  setBathrooms(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Any</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="filter-guests">Minimum Guests</label>
            <select
              id="filter-guests"
              className="select"
              value={guests}
              onChange={(e) => {
                setGuests(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any capacity</option>
              <option value="2">2+ guests</option>
              <option value="4">4+ guests</option>
              <option value="6">6+ guests</option>
              <option value="8">8+ guests</option>
            </select>
          </div>

          <div>
            <div className="filter-group-title">Amenities</div>
            {FILTER_AMENITIES.map((am) => (
              <label key={am} className="amenity-check">
                <input
                  type="checkbox"
                  checked={selectedAmenities.includes(am)}
                  onChange={() => toggleAmenity(am)}
                />
                <span>{am}</span>
              </label>
            ))}
          </div>
        </aside>

        {/* RESULTS */}
        <main>
          <div className="discover-toolbar">
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span className="tabular" style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                {loading ? "Loading…" : `${result.total} ${result.total === 1 ? "residence" : "residences"}`}
              </span>
              {collection && (
                <button type="button" className="badge badge-pine" onClick={() => setCollection("")} style={{ border: "none", cursor: "pointer" }}>
                  Collection: {collection} <X size={12} />
                </button>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <select
                className="select"
                aria-label="Sort residences"
                style={{ width: "auto", paddingBlock: 8 }}
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              >
                <option value="newest">Newest first</option>
                <option value="featured">Curated featured</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="bedrooms_desc">Most bedrooms</option>
              </select>

              <div
                style={{
                  display: "inline-flex",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-surface)",
                  overflow: "hidden",
                }}
              >
                <button
                  type="button"
                  aria-label="Grid view"
                  onClick={() => setViewMode("grid")}
                  style={{
                    padding: "8px 10px",
                    border: "none",
                    background: viewMode === "grid" ? "var(--pine)" : "transparent",
                    color: viewMode === "grid" ? "#FFFFFF" : "var(--ink-secondary)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <LayoutGrid size={17} />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  onClick={() => setViewMode("list")}
                  style={{
                    padding: "8px 10px",
                    border: "none",
                    background: viewMode === "list" ? "var(--pine)" : "transparent",
                    color: viewMode === "list" ? "#FFFFFF" : "var(--ink-secondary)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <List size={17} />
                </button>
              </div>
            </div>
          </div>

          {error && <div className="alert alert-error" style={{ marginBottom: 20 }}>{error}</div>}

          {loading ? (
            <PropertyGridSkeleton count={6} />
          ) : result.listings.length === 0 ? (
            <div className="empty-state">
              <h3>No matching residences</h3>
              <p>
                Try widening your price ceiling, selecting fewer amenities, or asking our live concierge
                to rank closest matches.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                <button type="button" className="btn btn-primary" onClick={resetFilters}>
                  Reset all filters
                </button>
                <Link to="/concierge" className="btn btn-outline">
                  Try Smart Concierge
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className={viewMode === "list" ? "property-list-view" : "property-grid"}>
                {result.listings.map((item) => (
                  <PropertyCard key={item._id} listing={item} layout={viewMode} />
                ))}
              </div>

              {result.totalPages > 1 && (
                <div
                  style={{
                    marginTop: 40,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 12,
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Previous
                  </button>
                  <span className="tabular" style={{ fontSize: "0.9rem", color: "var(--ink-secondary)" }}>
                    Page {result.page} of {result.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={page >= result.totalPages}
                    onClick={() => {
                      setPage((p) => p + 1);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default DiscoverPage;
