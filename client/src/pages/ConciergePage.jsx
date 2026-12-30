import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Sparkles, Send, Info } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PropertyCard from "../components/PropertyCard";
import { PropertyGridSkeleton } from "../components/Skeletons";
import { apiRequest } from "../utils/api";

const EXAMPLES = [
  "I need a two-bedroom apartment with a balcony, parking, and wifi under $400",
  "Quiet studio with a dedicated workspace for remote work under $200",
  "Family home with 3 bedrooms, garden, and outdoor dining",
  "Architectural villa or desert house with a soaking tub and patio",
];

const ConciergePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQ);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runSearch = async (text) => {
    const clean = text.trim();
    if (!clean) return;
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/assistant/recommend", {
        method: "POST",
        body: { query: clean },
      });
      setResponse(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQ) {
      runSearch(initialQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQ]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchParams({ q: query.trim() });
    runSearch(query);
  };

  const criteria = response?.parsedCriteria;

  return (
    <div>
      <Navbar />

      <div className="page-hero-band">
        <div className="container">
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 10 }} className="badge badge-pine">
            <Sparkles size={13} />
            Live Database Matcher
          </div>
          <h1 className="section-title">Property Concierge</h1>
          <p className="section-subtitle">
            Describe your ideal residence in plain English. Dream Nest extracts bedrooms, budget, location,
            and amenities to rank actual live MongoDB listings — zero invented results.
          </p>

          <form
            onSubmit={handleSubmit}
            style={{
              marginTop: 26,
              display: "flex",
              gap: 10,
              maxWidth: 780,
              flexWrap: "wrap",
            }}
          >
            <input
              type="text"
              className="input"
              style={{ flex: "1 1 320px", paddingBlock: 14, fontSize: "1rem" }}
              placeholder="e.g. Two-bedroom home with a workspace, free parking, under $360"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading || query.trim().length < 3}>
              <Send size={16} />
              {loading ? "Matching…" : "Find Matches"}
            </button>
          </form>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                className="chip"
                onClick={() => {
                  setQuery(ex);
                  setSearchParams({ q: ex });
                  runSearch(ex);
                }}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          {error && <div className="alert alert-error" style={{ marginBottom: 24 }}>{error}</div>}

          {loading ? (
            <PropertyGridSkeleton count={3} />
          ) : response ? (
            <>
              <div className="panel" style={{ marginBottom: 28 }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <p style={{ fontWeight: 600, fontSize: "1rem" }}>{response.summary}</p>
                  <span className="badge badge-info" style={{ display: "inline-flex", gap: 5 }}>
                    <Info size={12} /> {response.modeLabel} · {response.totalEvaluated} checked
                  </span>
                </div>

                {criteria && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
                    {criteria.minBedrooms !== null && (
                      <span className="badge badge-pine">
                        {criteria.minBedrooms === 0 ? "Studio layout" : `${criteria.minBedrooms}+ bedrooms`}
                      </span>
                    )}
                    {criteria.minBathrooms !== null && (
                      <span className="badge badge-pine">{criteria.minBathrooms}+ bathrooms</span>
                    )}
                    {criteria.minGuests !== null && (
                      <span className="badge badge-pine">{criteria.minGuests}+ guests</span>
                    )}
                    {criteria.maxPrice !== null && (
                      <span className="badge badge-bronze">Max ${criteria.maxPrice}/night</span>
                    )}
                    {criteria.desiredCategories?.map((c) => (
                      <span key={c} className="badge badge-pine">{c}</span>
                    ))}
                    {criteria.desiredAmenities?.map((a) => (
                      <span key={a} className="badge badge-pine">{a}</span>
                    ))}
                    {criteria.matchedLocations?.map((l) => (
                      <span key={l} className="badge badge-info">{l}</span>
                    ))}
                  </div>
                )}
              </div>

              {response.matches?.length > 0 ? (
                <div className="property-grid">
                  {response.matches.map((entry) => (
                    <div key={entry.listing._id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <PropertyCard listing={entry.listing} matchInfo={entry} />
                      {entry.missingNotes?.length > 0 && (
                        <div style={{ fontSize: "0.79rem", color: "var(--ink-muted)", paddingInline: 4 }}>
                          Note: {entry.missingNotes.join(" · ")}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <h3>No exact matches found</h3>
                  <p>Try relaxing your price limit or removing one specific amenity.</p>
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <Sparkles size={30} color="var(--pine)" />
              <h3>Start with a lifestyle or requirement</h3>
              <p>
                Choose one of the prompts above or write your own request to score every available
                residence in real time.
              </p>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default ConciergePage;
