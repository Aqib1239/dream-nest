import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Check, Minus, Trash2, Scale, Plus } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { apiRequest, FALLBACK_IMAGE, formatCurrency, getAssetUrl, normalizeAmenitiesList } from "../utils/api";
import { clearCompareIds, removeCompareId } from "../redux/state";

const ComparePage = () => {
  const compareIds = useSelector((state) => state.compareIds || []);
  const dispatch = useDispatch();

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (compareIds.length === 0) {
        setListings([]);
        return;
      }
      setLoading(true);
      try {
        const data = await apiRequest("/properties/compare", {
          method: "POST",
          body: { ids: compareIds },
        });
        if (active) setListings(data.listings || []);
      } catch {
        if (active) setListings([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [compareIds]);

  const allAmenities = useMemo(() => {
    const set = new Set();
    listings.forEach((l) => normalizeAmenitiesList(l.amenities).forEach((a) => set.add(a)));
    return [...set].sort();
  }, [listings]);

  return (
    <div>
      <Navbar />

      <div className="page-hero-band">
        <div className="container" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div>
            <h1 className="section-title">Compare Residences</h1>
            <p className="section-subtitle">
              Evaluate up to four properties side by side across nightly rate, living space, location, and amenities.
            </p>
          </div>
          {listings.length > 0 && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => dispatch(clearCompareIds())}>
              Clear all
            </button>
          )}
        </div>
      </div>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          {loading ? (
            <div className="skeleton" style={{ height: 420, borderRadius: "var(--radius-md)" }} />
          ) : listings.length === 0 ? (
            <div className="empty-state">
              <Scale size={32} color="var(--pine)" />
              <h3>No properties selected for comparison</h3>
              <p>Click the scale icon on any residence card or property page to compare up to 4 homes side by side.</p>
              <Link to="/discover" className="btn btn-primary">
                <Plus size={16} /> Browse Residences
              </Link>
            </div>
          ) : (
            <div className="compare-scroll">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th className="row-label">Residence</th>
                    {listings.map((item) => (
                      <th key={item._id} style={{ background: "var(--bg-surface)" }}>
                        <div style={{ position: "relative" }}>
                          <Link to={`/properties/${item._id}`}>
                            <img
                              src={getAssetUrl(item.listingPhotoPaths?.[0])}
                              alt={item.title}
                              style={{
                                width: "100%",
                                height: "170px",
                                objectFit: "cover",
                                borderRadius: "var(--radius-sm)",
                                marginBottom: 12,
                              }}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = FALLBACK_IMAGE;
                              }}
                            />
                          </Link>
                          <button
                            type="button"
                            aria-label={`Remove ${item.title}`}
                            onClick={() => dispatch(removeCompareId(item._id))}
                            style={{
                              position: "absolute",
                              top: 8,
                              right: 8,
                              width: 30,
                              height: 30,
                              borderRadius: "50%",
                              border: "none",
                              background: "rgba(255,255,255,0.92)",
                              color: "var(--danger)",
                              display: "grid",
                              placeItems: "center",
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <Link to={`/properties/${item._id}`} className="serif" style={{ fontSize: "1.12rem", display: "block" }}>
                          {item.title}
                        </Link>
                        <div style={{ fontSize: "0.82rem", color: "var(--ink-muted)", fontWeight: 500, marginTop: 2 }}>
                          {item.city}, {item.country}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="tabular">
                  <tr>
                    <td className="row-label">Nightly Rate</td>
                    {listings.map((item) => (
                      <td key={item._id}>
                        <strong style={{ fontSize: "1.15rem", color: "var(--pine)" }}>
                          {formatCurrency(item.price)}
                        </strong>{" "}
                        <span style={{ color: "var(--ink-muted)" }}>/ night</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="row-label">Category</td>
                    {listings.map((item) => (
                      <td key={item._id}>
                        <span className="badge badge-pine">{item.category}</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="row-label">Space Type</td>
                    {listings.map((item) => (
                      <td key={item._id}>{item.type}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="row-label">Floor Area</td>
                    {listings.map((item) => (
                      <td key={item._id}>
                        {item.areaSqFt ? `${item.areaSqFt.toLocaleString()} sq ft` : "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="row-label">Capacity</td>
                    {listings.map((item) => (
                      <td key={item._id}>{item.guestCount} guests</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="row-label">Bedrooms / Baths</td>
                    {listings.map((item) => (
                      <td key={item._id}>
                        {item.bedroomCount === 0 ? "Studio" : `${item.bedroomCount} bd`} · {item.bathroomCount} ba
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="row-label">Highlight</td>
                    {listings.map((item) => (
                      <td key={item._id} style={{ color: "var(--ink-secondary)" }}>
                        {item.highlight}
                      </td>
                    ))}
                  </tr>
                  {allAmenities.map((amenity) => (
                    <tr key={amenity}>
                      <td className="row-label">{amenity}</td>
                      {listings.map((item) => {
                        const has = normalizeAmenitiesList(item.amenities).some(
                          (a) => a.toLowerCase() === amenity.toLowerCase()
                        );
                        return (
                          <td key={item._id}>
                            {has ? (
                              <span style={{ color: "var(--success)", display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 600 }}>
                                <Check size={16} /> Included
                              </span>
                            ) : (
                              <span style={{ color: "var(--ink-muted)" }}>
                                <Minus size={15} />
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr>
                    <td className="row-label">Action</td>
                    {listings.map((item) => (
                      <td key={item._id}>
                        <Link to={`/properties/${item._id}`} className="btn btn-primary btn-sm btn-block">
                          View Residence
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default ComparePage;
