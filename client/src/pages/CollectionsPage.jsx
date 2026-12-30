import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowRight } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { apiRequest, FALLBACK_IMAGE, getAssetUrl } from "../utils/api";

const CollectionsPage = () => {
  const user = useSelector((state) => state.user);
  const token = useSelector((state) => state.token);

  const [curated, setCurated] = useState([]);
  const [myCollections, setMyCollections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const overview = await apiRequest("/properties/meta/overview");
        if (active) setCurated(overview.collections || []);
        if (user?._id && token) {
          const mine = await apiRequest(`/users/${user._id}/collections`, { token });
          if (active) setMyCollections(mine.collections || []);
        }
      } catch {
        // leave empty gracefully
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [user?._id, token]);

  return (
    <div>
      <Navbar />

      <div className="page-hero-band">
        <div className="container">
          <h1 className="section-title">Curated Collections</h1>
          <p className="section-subtitle">
            Explore themed edits compiled live from Dream Nest’s archive — plus your own personal moodboards.
          </p>
        </div>
      </div>

      <section className="section">
        <div className="container">
          <h2 className="serif" style={{ fontSize: "1.6rem", marginBottom: 22 }}>
            Editorial Edits
          </h2>
          {loading ? (
            <div className="collections-grid">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton" style={{ aspectRatio: "3/4", borderRadius: "var(--radius-md)" }} />
              ))}
            </div>
          ) : (
            <div className="collections-grid">
              {curated.map((col) => (
                <Link
                  key={col.slug}
                  to={`/discover?collection=${encodeURIComponent(col.slug)}`}
                  className="collection-tile"
                >
                  <img
                    src={getAssetUrl(col.coverPhoto)}
                    alt={col.title}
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
          )}

          <div style={{ marginTop: 64 }}>
            <div className="section-head" style={{ marginBottom: 22 }}>
              <h2 className="serif" style={{ fontSize: "1.6rem" }}>
                Your Personal Collections
              </h2>
              {user && (
                <Link to="/dashboard?tab=saved" className="section-link">
                  Manage in dashboard <ArrowRight size={15} />
                </Link>
              )}
            </div>

            {!user ? (
              <div className="empty-state">
                <h3>Organize stays your way</h3>
                <p>Sign in to create custom collections like “Autumn Workcation” or “Coastal Architecture”.</p>
                <Link to="/login" className="btn btn-primary">
                  Sign In
                </Link>
              </div>
            ) : myCollections.length === 0 ? (
              <div className="empty-state">
                <h3>No personal collections yet</h3>
                <p>Open any property and click “Collection” to build your first shortlist.</p>
                <Link to="/discover" className="btn btn-primary">
                  Browse Residences
                </Link>
              </div>
            ) : (
              <div className="property-grid">
                {myCollections.map((col) => {
                  const thumb = col.listings?.[0]?.listingPhotoPaths?.[0];
                  return (
                    <Link key={col._id} to="/dashboard?tab=saved" className="property-card">
                      <div className="card-media">
                        <img
                          src={getAssetUrl(thumb)}
                          alt={col.name}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_IMAGE;
                          }}
                        />
                      </div>
                      <div className="card-body">
                        <h3 className="card-title">{col.name}</h3>
                        <p className="card-highlight">{col.description || "Personal curated board"}</p>
                        <div className="card-footer">
                          <span className="tabular" style={{ fontWeight: 600, fontSize: "0.88rem" }}>
                            {col.listings?.length || 0} saved
                          </span>
                          <span className="section-link" style={{ fontSize: "0.84rem" }}>
                            Open board <ArrowRight size={14} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default CollectionsPage;
