import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, MapPin, Search, Sparkles } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PropertyCard from "../components/PropertyCard";
import { PropertyGridSkeleton } from "../components/Skeletons";
import { categories, getCategoryMeta } from "../data";
import { apiRequest, FALLBACK_IMAGE, formatCurrency, getAssetUrl } from "../utils/api";

const HomePage = () => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Hero Discovery Search state
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [guests, setGuests] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // Concierge teaser input
  const [assistantPrompt, setAssistantPrompt] = useState("");

  useEffect(() => {
    let active = true;
    const loadOverview = async () => {
      try {
        const data = await apiRequest("/properties/meta/overview");
        if (active) setOverview(data);
      } catch (err) {
        if (active) setError(err.message || "Unable to load residences right now.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchText.trim()) params.set("search", searchText.trim());
    if (selectedCategory && selectedCategory !== "All") params.set("category", selectedCategory);
    if (guests) params.set("guests", guests);
    if (maxPrice) params.set("maxPrice", maxPrice);
    navigate(`/discover${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleConciergeSubmit = (e) => {
    e.preventDefault();
    const q = assistantPrompt.trim();
    navigate(q ? `/concierge?q=${encodeURIComponent(q)}` : "/concierge");
  };

  const featured = overview?.featured || [];
  const leadResidence = featured[0] || null;
  const sideFeatured = featured.slice(1, 5);
  const collections = overview?.collections || [];
  const destinations = overview?.destinations || [];
  const categoryStats = overview?.categories || [];
  const recent = overview?.recent || [];

  return (
    <div>
      <Navbar overlay />

      {/* HERO */}
      <section className="hero">
        <img
          src="/assets/editorial/hero-villa.jpg"
          alt="Sunlit limestone architectural villa framed by olive trees and a calm lap pool"
          className="hero-media"
        />
        <div className="hero-scrim" />

        <div className="container hero-content">
          <div className="hero-grid">
            <div>
              <h1 className="hero-title">
                Homes conceived for light, quiet, and how you live.
              </h1>
              <p className="hero-subtitle">
                Discover design-led residences, sunlit studios, and architectural retreats
                directly from owners — built to compare, save in collections, and book cleanly.
              </p>
            </div>

            {leadResidence && (
              <Link to={`/properties/${leadResidence._id}`} className="hero-spotlight">
                <div className="hero-spotlight-loc">
                  <MapPin size={13} />
                  <span>
                    {leadResidence.city}, {leadResidence.country}
                  </span>
                </div>
                <div className="hero-spotlight-title">{leadResidence.title}</div>
                <div className="hero-spotlight-meta tabular">
                  <span>{formatCurrency(leadResidence.price)} / night</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    View <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            )}
          </div>

          <form className="hero-search" onSubmit={handleHeroSearch} aria-label="Discover properties">
            <div className="hero-search-cell">
              <label htmlFor="hero-dest">Location or keyword</label>
              <input
                id="hero-dest"
                type="text"
                placeholder="City, architecture, balcony…"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            <div className="hero-search-cell">
              <label htmlFor="hero-cat">Lifestyle</label>
              <select
                id="hero-cat"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.label} value={c.label}>
                    {c.label === "All" ? "Any category" : c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="hero-search-cell">
              <label htmlFor="hero-guests">Guests</label>
              <select id="hero-guests" value={guests} onChange={(e) => setGuests(e.target.value)}>
                <option value="">Any</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="4">4+</option>
                <option value="6">6+</option>
              </select>
            </div>

            <div className="hero-search-cell">
              <label htmlFor="hero-price">Max / night</label>
              <select id="hero-price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}>
                <option value="">Any price</option>
                <option value="200">Under $200</option>
                <option value="300">Under $300</option>
                <option value="450">Under $450</option>
                <option value="700">Under $700</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary hero-search-submit">
              <Search size={17} />
              Explore
            </button>
          </form>
        </div>
      </section>

      {error && (
        <div className="container" style={{ marginTop: 28 }}>
          <div className="alert alert-error">{error}</div>
        </div>
      )}

      {/* FEATURED EDITORIAL SHOWCASE */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">Featured Residences</h2>
              <p className="section-subtitle">
                Hand-selected homes pairing architectural craft with generous natural light and thoughtful amenities.
              </p>
            </div>
            <Link to="/discover?sort=featured" className="section-link">
              View all residences <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <PropertyGridSkeleton count={3} />
          ) : leadResidence ? (
            <div className="featured-editorial">
              <Link to={`/properties/${leadResidence._id}`} className="featured-lead">
                <img
                  src={getAssetUrl(leadResidence.listingPhotoPaths?.[0])}
                  alt={leadResidence.title}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_IMAGE;
                  }}
                />
                <div className="featured-lead-scrim" />
                <div className="featured-lead-body">
                  <span className="badge badge-bronze" style={{ background: "rgba(255,255,255,0.92)", color: "#15211C" }}>
                    {leadResidence.category}
                  </span>
                  <h3 className="featured-lead-title">{leadResidence.title}</h3>
                  <p className="featured-lead-desc">{leadResidence.highlight}</p>
                  <div className="featured-lead-foot tabular">
                    <span>
                      {leadResidence.city}, {leadResidence.country} ·{" "}
                      {leadResidence.bedroomCount === 0
                        ? "Studio"
                        : `${leadResidence.bedroomCount} bedrooms`}{" "}
                      · {leadResidence.guestCount} guests
                    </span>
                    <strong style={{ fontSize: "1.15rem" }}>
                      {formatCurrency(leadResidence.price)}/night
                    </strong>
                  </div>
                </div>
              </Link>

              <div className="featured-subgrid">
                {sideFeatured.map((item) => (
                  <PropertyCard key={item._id} listing={item} />
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <h3>No featured residences yet</h3>
              <p>Publish the first residence to start curating Dream Nest.</p>
              <Link to="/create-listing" className="btn btn-primary">
                Publish a Residence
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* EXPLORE BY CATEGORY */}
      {categoryStats.length > 0 && (
        <section className="section section-muted" style={{ paddingBlock: 56 }}>
          <div className="container">
            <div className="section-head" style={{ marginBottom: 24 }}>
              <div>
                <h2 className="section-title">Browse by Setting</h2>
                <p className="section-subtitle">
                  Filter straight into ocean terraces, urban studios, desert glass houses, or timber retreats.
                </p>
              </div>
              <Link to="/discover" className="section-link">
                Open discovery filters <ArrowRight size={16} />
              </Link>
            </div>

            <div className="category-strip">
              {categoryStats.map((cat) => {
                const meta = getCategoryMeta(cat.label);
                const Icon = meta.icon;
                return (
                  <Link
                    key={cat.label}
                    to={`/discover?category=${encodeURIComponent(cat.label)}`}
                    className="cat-card"
                  >
                    <Icon size={22} color="var(--pine)" />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>{cat.label}</div>
                      <div className="cat-card-count">
                        {cat.count} {cat.count === 1 ? "stay" : "stays"} · avg {formatCurrency(cat.avgPrice)}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* CURATED COLLECTIONS */}
      {collections.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">Curated Collections</h2>
                <p className="section-subtitle">
                  Living environments organized around how you spend your days — deep focus, outdoor mornings, or family gatherings.
                </p>
              </div>
              <Link to="/collections" className="section-link">
                Explore collections <ArrowRight size={16} />
              </Link>
            </div>

            <div className="collections-grid">
              {collections.map((col) => (
                <Link
                  key={col.slug}
                  to={`/discover?collection=${encodeURIComponent(col.slug)}`}
                  className="collection-tile"
                >
                  <img
                    src={getAssetUrl(col.coverPhoto)}
                    alt={col.title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                  />
                  <div className="collection-tile-scrim" />
                  <div className="collection-tile-body">
                    <div className="collection-tile-count tabular">
                      {col.count} {col.count === 1 ? "residence" : "residences"}
                    </div>
                    <h3 className="collection-tile-title">{col.title}</h3>
                    <p className="collection-tile-sub">{col.subtitle}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TRENDING DESTINATIONS */}
      {destinations.length > 0 && (
        <section className="section section-muted">
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">Notable Destinations</h2>
                <p className="section-subtitle">
                  Active neighborhoods and coastal enclaves across the live Dream Nest archive.
                </p>
              </div>
            </div>

            <div className="destinations-grid">
              {destinations.map((d) => (
                <Link
                  key={`${d.city}-${d.country}`}
                  to={`/discover?city=${encodeURIComponent(d.city)}`}
                  className="destination-card"
                >
                  <img
                    src={getAssetUrl(d.coverPhoto)}
                    alt={`${d.city}, ${d.country}`}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                  />
                  <div>
                    <div className="destination-name">{d.city}</div>
                    <div className="destination-country">{d.country}</div>
                    <div className="destination-meta">
                      {d.count} {d.count === 1 ? "residence" : "residences"} · From {formatCurrency(d.minPrice)}/nt
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* RECENTLY ADDED */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 className="section-title">Recently Added</h2>
              <p className="section-subtitle">
                Freshly published homes ready to save, compare side by side, or request directly from their owner.
              </p>
            </div>
            <Link to="/discover?sort=newest" className="section-link">
              Browse all {overview?.totalListings || ""} stays <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <PropertyGridSkeleton count={6} />
          ) : (
            <div className="property-grid">
              {recent.slice(0, 6).map((item) => (
                <PropertyCard key={item._id} listing={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* LIVE CONCIERGE CALLOUT */}
      <section className="section section-dark">
        <div className="container">
          <div className="editorial-split">
            <div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  color: "#E7D2B9",
                  fontSize: "0.86rem",
                  fontWeight: 600,
                  marginBottom: 14,
                }}
              >
                <Sparkles size={16} />
                Live Database Matcher
              </div>
              <h2 className="section-title" style={{ color: "#FFFFFF" }}>
                Describe the stay you have in mind. We’ll match real listings immediately.
              </h2>
              <p className="section-subtitle" style={{ marginTop: 14 }}>
                Ask naturally for bedroom count, nightly budget, workspace, balcony, parking, or setting.
                Every result comes straight from active Dream Nest listings with transparent match criteria —
                no invented properties.
              </p>

              <form className="concierge-prompt-row" onSubmit={handleConciergeSubmit}>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. 2-bedroom place with a balcony, parking, under $400"
                  value={assistantPrompt}
                  onChange={(e) => setAssistantPrompt(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-lg"
                  style={{ background: "#E7D2B9", color: "#15211C" }}
                >
                  Match Homes
                </button>
              </form>
            </div>

            <div
              style={{
                background: "var(--bg-dark-soft)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: "var(--radius-lg)",
                padding: 28,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ fontSize: "0.82rem", color: "#D2C3AF", fontWeight: 700 }}>
                Try a natural search
              </div>
              {[
                "Two-bedroom apartment with free parking and wifi under $360",
                "Family home with 3+ bedrooms, garden, and outdoor dining",
                "Quiet studio with a dedicated workspace for remote work",
                "Desert or coastal house with a soaking tub and patio",
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => navigate(`/concierge?q=${encodeURIComponent(prompt)}`)}
                  style={{
                    textAlign: "left",
                    padding: "13px 16px",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: "rgba(255,255,255,0.04)",
                    color: "#F6F7F4",
                    fontSize: "0.9rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <span>“{prompt}”</span>
                  <ArrowRight size={15} style={{ flexShrink: 0, opacity: 0.7 }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HOST CALLOUT */}
      <section className="section">
        <div className="container">
          <div className="editorial-split">
            <img
              src="/assets/editorial/host-home.jpg"
              alt="Contemporary cedar and stucco family home surrounded by gravel garden paths"
              className="editorial-split-img"
              loading="lazy"
            />
            <div>
              <h2 className="section-title">Share an extraordinary space with thoughtful guests.</h2>
              <p className="section-subtitle" style={{ marginTop: 14 }}>
                Publish multi-photo galleries with drag-and-drop ordering, review guest booking requests
                before accepting, respond to direct inquiries, and pause availability any time from your
                Dream Nest dashboard.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 26 }}>
                <Link to="/create-listing" className="btn btn-primary btn-lg">
                  Publish Your Place
                </Link>
                <Link to="/compare" className="btn btn-outline btn-lg">
                  Compare Listings
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
