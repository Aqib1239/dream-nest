import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard,
  Heart,
  Calendar,
  Home,
  Inbox,
  MessageSquare,
  Settings,
  Plus,
  Trash2,
  Edit3,
  PauseCircle,
  PlayCircle,
  Check,
  X,
  Upload,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PropertyCard from "../components/PropertyCard";
import {
  apiRequest,
  FALLBACK_IMAGE,
  formatCurrency,
  formatDateShort,
  getAssetUrl,
  getInitials,
} from "../utils/api";
import { setCollections, setUser, setWishList, showToast } from "../redux/state";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "saved", label: "Saved & Collections", icon: Heart },
  { id: "trips", label: "Booking History", icon: Calendar },
  { id: "properties", label: "My Listings", icon: Home },
  { id: "reservations", label: "Host Requests", icon: Inbox },
  { id: "inquiries", label: "Inquiries", icon: MessageSquare },
  { id: "settings", label: "Profile & Settings", icon: Settings },
];

const DashboardPage = ({ defaultTab = "overview" }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || defaultTab;

  const user = useSelector((state) => state.user);
  const token = useSelector((state) => state.token);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [metrics, setMetrics] = useState(null);
  const [wishList, setLocalWishList] = useState([]);
  const [collections, setLocalCollections] = useState([]);
  const [trips, setTrips] = useState([]);
  const [properties, setProperties] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [inquiries, setInquiries] = useState({ sent: [], received: [] });
  const [loading, setLoading] = useState(true);

  // Collections form
  const [newColName, setNewColName] = useState("");
  const [newColDesc, setNewColDesc] = useState("");

  // Host reply draft map
  const [noteDrafts, setNoteDrafts] = useState({});
  const [replyDrafts, setReplyDrafts] = useState({});

  // Profile form
  const [profileForm, setProfileForm] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    location: user?.location || "",
    phone: user?.phone || "",
    bio: user?.bio || "",
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "" });

  const selectTab = (id) => setSearchParams({ tab: id });

  const loadAll = useCallback(async () => {
    if (!user?._id || !token) return;
    setLoading(true);
    try {
      const [dash, wish, cols, tripData, propData, resData, inqData] = await Promise.all([
        apiRequest(`/users/${user._id}/dashboard`, { token }),
        apiRequest(`/users/${user._id}/wishlist`, { token }),
        apiRequest(`/users/${user._id}/collections`, { token }),
        apiRequest(`/users/${user._id}/trips`, { token }),
        apiRequest(`/users/${user._id}/properties`, { token }),
        apiRequest(`/users/${user._id}/reservations`, { token }),
        apiRequest(`/users/${user._id}/inquiries`, { token }),
      ]);
      setMetrics(dash);
      setLocalWishList(wish.wishList || []);
      dispatch(setWishList(wish.wishList || []));
      setLocalCollections(cols.collections || []);
      dispatch(setCollections(cols.collections || []));
      setTrips(tripData || []);
      setProperties(propData || []);
      setReservations(resData || []);
      setInquiries(inqData || { sent: [], received: [] });
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    } finally {
      setLoading(false);
    }
  }, [user?._id, token, dispatch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleBookingStatus = async (bookingId, status, hostNote = "") => {
    try {
      await apiRequest(`/bookings/${bookingId}/status`, {
        method: "PATCH",
        token,
        body: { status, hostNote },
      });
      dispatch(showToast({ message: `Booking marked as ${status}.`, tone: "success" }));
      loadAll();
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  const handleTogglePropertyAvailability = async (listing) => {
    try {
      await apiRequest(`/properties/${listing._id}`, {
        method: "PATCH",
        token,
        body: { isAvailable: !listing.isAvailable },
      });
      dispatch(
        showToast({
          message: listing.isAvailable ? "Listing paused." : "Listing reactivated.",
          tone: "success",
        })
      );
      loadAll();
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  const handleDeleteProperty = async (listingId) => {
    if (!window.confirm("Delete this property permanently? Pending requests will be cancelled.")) return;
    try {
      await apiRequest(`/properties/${listingId}`, { method: "DELETE", token });
      dispatch(showToast({ message: "Property deleted.", tone: "success" }));
      loadAll();
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    try {
      const data = await apiRequest(`/users/${user._id}/collections`, {
        method: "POST",
        token,
        body: { name: newColName.trim(), description: newColDesc.trim() },
      });
      setLocalCollections(data.collections);
      dispatch(setCollections(data.collections));
      setNewColName("");
      setNewColDesc("");
      dispatch(showToast({ message: "Collection created.", tone: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  const handleDeleteCollection = async (colId) => {
    try {
      const data = await apiRequest(`/users/${user._id}/collections/${colId}`, {
        method: "DELETE",
        token,
      });
      setLocalCollections(data.collections);
      dispatch(setCollections(data.collections));
      dispatch(showToast({ message: "Collection removed.", tone: "info" }));
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  const handleReplyInquiry = async (inquiryId) => {
    const reply = (replyDrafts[inquiryId] || "").trim();
    if (!reply) return;
    try {
      await apiRequest(`/inquiries/${inquiryId}/reply`, {
        method: "PATCH",
        token,
        body: { reply },
      });
      dispatch(showToast({ message: "Reply sent.", tone: "success" }));
      setReplyDrafts((p) => ({ ...p, [inquiryId]: "" }));
      loadAll();
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(profileForm).forEach(([k, v]) => fd.append(k, v));
      if (avatarFile) fd.append("profileImage", avatarFile);
      const data = await apiRequest(`/users/${user._id}/profile`, {
        method: "PATCH",
        token,
        body: fd,
        isFormData: true,
      });
      dispatch(setUser(data.user));
      setAvatarFile(null);
      dispatch(showToast({ message: "Profile updated.", tone: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/users/${user._id}/password`, {
        method: "PATCH",
        token,
        body: pwdForm,
      });
      setPwdForm({ currentPassword: "", newPassword: "" });
      dispatch(showToast({ message: "Password updated successfully.", tone: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  return (
    <div>
      <Navbar />

      <div className="page-hero-band">
        <div className="container" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {user?.profileImagePath ? (
              <img
                src={getAssetUrl(user.profileImagePath)}
                alt={user.firstName}
                style={{ width: 58, height: 58, borderRadius: "50%", objectFit: "cover" }}
              />
            ) : (
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: "50%",
                  background: "var(--pine)",
                  color: "#FFFFFF",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 700,
                  fontSize: "1.2rem",
                }}
              >
                {getInitials(user?.firstName, user?.lastName)}
              </div>
            )}
            <div>
              <h1 className="section-title" style={{ fontSize: "1.95rem" }}>
                {user?.firstName} {user?.lastName}
              </h1>
              <p style={{ color: "var(--ink-muted)", fontSize: "0.9rem" }}>
                {user?.location || user?.email}
              </p>
            </div>
          </div>

          <Link to="/create-listing" className="btn btn-primary">
            <Plus size={16} /> Publish a Residence
          </Link>
        </div>
      </div>

      <div className="container dashboard-layout">
        <aside className="dashboard-sidebar" aria-label="Dashboard sections">
          {TABS.map((t) => {
            const Icon = t.icon;
            const badgeVal =
              t.id === "reservations"
                ? metrics?.pendingRequestsCount
                : t.id === "inquiries"
                ? metrics?.openInquiriesCount
                : 0;
            return (
              <button
                key={t.id}
                type="button"
                className={`dash-tab ${activeTab === t.id ? "active" : ""}`}
                onClick={() => selectTab(t.id)}
              >
                <span className="dash-tab-left">
                  <Icon size={17} />
                  <span>{t.label}</span>
                </span>
                {badgeVal > 0 && (
                  <span className="nav-count" style={{ background: activeTab === t.id ? "#FFFFFF" : "var(--bronze)", color: activeTab === t.id ? "var(--pine)" : "#FFFFFF" }}>
                    {badgeVal}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <main>
          {loading ? (
            <div className="skeleton" style={{ height: 320 }} />
          ) : (
            <>
              {/* OVERVIEW */}
              {activeTab === "overview" && (
                <div>
                  <div className="metric-grid">
                    <div className="metric-card">
                      <div className="metric-label">Saved Properties</div>
                      <div className="metric-val">{metrics?.savedCount ?? 0}</div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Your Booking Requests</div>
                      <div className="metric-val">{metrics?.tripsCount ?? 0}</div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Active Listings</div>
                      <div className="metric-val">{metrics?.propertiesCount ?? 0}</div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Accepted Host Revenue</div>
                      <div className="metric-val">{formatCurrency(metrics?.acceptedRevenue ?? 0)}</div>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 20 }}>
                    <div className="panel">
                      <h2 className="serif" style={{ fontSize: "1.3rem", marginBottom: 10 }}>
                        Incoming Host Actions
                      </h2>
                      <p style={{ color: "var(--ink-secondary)", fontSize: "0.92rem", marginBottom: 16 }}>
                        You have <strong>{metrics?.pendingRequestsCount ?? 0}</strong> pending booking{" "}
                        {metrics?.pendingRequestsCount === 1 ? "request" : "requests"} and{" "}
                        <strong>{metrics?.openInquiriesCount ?? 0}</strong> unanswered{" "}
                        {metrics?.openInquiriesCount === 1 ? "inquiry" : "inquiries"}.
                      </p>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => selectTab("reservations")}>
                          Review Requests
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => selectTab("inquiries")}>
                          Open Inquiries
                        </button>
                      </div>
                    </div>

                    <div className="panel">
                      <h2 className="serif" style={{ fontSize: "1.3rem", marginBottom: 10 }}>
                        Quick Navigation
                      </h2>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
                        <Link to="/discover" className="btn btn-outline btn-sm">Discover Homes</Link>
                        <Link to="/compare" className="btn btn-outline btn-sm">Compare Shortlist</Link>
                        <Link to="/concierge" className="btn btn-outline btn-sm">Smart Concierge</Link>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => selectTab("saved")}>
                          View Wishlist
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SAVED & COLLECTIONS */}
              {activeTab === "saved" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
                  <div>
                    <h2 className="serif" style={{ fontSize: "1.6rem", marginBottom: 16 }}>
                      Saved Residences ({wishList.length})
                    </h2>
                    {wishList.length === 0 ? (
                      <div className="empty-state">
                        <h3>Nothing saved yet</h3>
                        <p>Tap the heart icon on any residence to keep it here for quick access.</p>
                        <Link to="/discover" className="btn btn-primary">Explore Residences</Link>
                      </div>
                    ) : (
                      <div className="property-grid">
                        {wishList.map((item) => (
                          <PropertyCard key={item._id} listing={item} />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="panel">
                    <h2 className="serif" style={{ fontSize: "1.45rem", marginBottom: 6 }}>
                      Personal Collections
                    </h2>
                    <p style={{ color: "var(--ink-secondary)", fontSize: "0.9rem", marginBottom: 18 }}>
                      Group residences into themed trip boards.
                    </p>

                    <form
                      onSubmit={handleCreateCollection}
                      style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 22 }}
                    >
                      <input
                        className="input"
                        style={{ flex: "1 1 200px" }}
                        placeholder="Collection name (e.g. Summer Coast)"
                        value={newColName}
                        onChange={(e) => setNewColName(e.target.value)}
                        required
                      />
                      <input
                        className="input"
                        style={{ flex: "1 1 240px" }}
                        placeholder="Short note (optional)"
                        value={newColDesc}
                        onChange={(e) => setNewColDesc(e.target.value)}
                      />
                      <button type="submit" className="btn btn-primary">
                        Create Board
                      </button>
                    </form>

                    {collections.length === 0 ? (
                      <p style={{ fontSize: "0.9rem", color: "var(--ink-muted)" }}>No custom collections yet.</p>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        {collections.map((col) => (
                          <div
                            key={col._id}
                            style={{
                              border: "1px solid var(--border)",
                              borderRadius: "var(--radius-sm)",
                              padding: 16,
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                              <div>
                                <h3 className="serif" style={{ fontSize: "1.18rem" }}>{col.name}</h3>
                                {col.description && (
                                  <p style={{ fontSize: "0.85rem", color: "var(--ink-secondary)" }}>{col.description}</p>
                                )}
                              </div>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteCollection(col._id)}
                              >
                                <Trash2 size={14} /> Delete
                              </button>
                            </div>
                            {col.listings?.length > 0 && (
                              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
                                {col.listings.map((l) => (
                                  <Link
                                    key={l._id}
                                    to={`/properties/${l._id}`}
                                    className="chip"
                                    style={{ fontSize: "0.82rem" }}
                                  >
                                    {l.title} · {formatCurrency(l.price)}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TRIPS / BOOKING HISTORY */}
              {activeTab === "trips" && (
                <div>
                  <h2 className="serif" style={{ fontSize: "1.6rem", marginBottom: 18 }}>
                    Your Booking History ({trips.length})
                  </h2>
                  {trips.length === 0 ? (
                    <div className="empty-state">
                      <h3>No booking requests yet</h3>
                      <p>Choose dates on any residence page to submit a request to its owner.</p>
                      <Link to="/discover" className="btn btn-primary">Discover Stays</Link>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                      {trips.map((b) => {
                        const l = b.listingId;
                        return (
                          <div key={b._id} className="booking-row">
                            <img
                              src={getAssetUrl(l?.listingPhotoPaths?.[0])}
                              alt={l?.title || "Residence"}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = FALLBACK_IMAGE;
                              }}
                            />
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                <span className={`badge badge-${b.status}`}>{b.status}</span>
                                <span className="tabular" style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
                                  {formatDateShort(b.startDate)} → {formatDateShort(b.endDate)} · {b.nights} nights
                                </span>
                              </div>
                              <Link to={l ? `/properties/${l._id}` : "#"} className="serif" style={{ fontSize: "1.22rem" }}>
                                {l?.title || "Removed Residence"}
                              </Link>
                              <div style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginTop: 4 }}>
                                Host: {b.hostId?.firstName} {b.hostId?.lastName} · {b.guests} guest{b.guests === 1 ? "" : "s"}
                              </div>
                              {b.hostNote && (
                                <p style={{ fontSize: "0.84rem", color: "var(--pine)", marginTop: 6 }}>
                                  Host reply: “{b.hostNote}”
                                </p>
                              )}
                            </div>
                            <div style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-end" }}>
                              <strong className="tabular" style={{ fontSize: "1.15rem" }}>
                                {formatCurrency(b.totalPrice)}
                              </strong>
                              {["pending", "accepted"].includes(b.status) && (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleBookingStatus(b._id, "cancelled")}
                                >
                                  Cancel Request
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* MY LISTINGS */}
              {activeTab === "properties" && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
                    <h2 className="serif" style={{ fontSize: "1.6rem" }}>
                      My Listings ({properties.length})
                    </h2>
                    <Link to="/create-listing" className="btn btn-primary btn-sm">
                      <Plus size={15} /> Add Listing
                    </Link>
                  </div>

                  {properties.length === 0 ? (
                    <div className="empty-state">
                      <h3>You haven’t published a residence yet</h3>
                      <p>List an apartment, villa, studio, or retreat to accept direct requests.</p>
                      <Link to="/create-listing" className="btn btn-primary">Publish Your First Place</Link>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                      {properties.map((p) => (
                        <div key={p._id} className="booking-row">
                          <img
                            src={getAssetUrl(p.listingPhotoPaths?.[0])}
                            alt={p.title}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = FALLBACK_IMAGE;
                            }}
                          />
                          <div>
                            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
                              <span className={`badge ${p.isAvailable ? "badge-active" : "badge-paused"}`}>
                                {p.isAvailable ? "Active" : "Paused"}
                              </span>
                              <span className="badge badge-pine">{p.category}</span>
                            </div>
                            <Link to={`/properties/${p._id}`} className="serif" style={{ fontSize: "1.22rem" }}>
                              {p.title}
                            </Link>
                            <div className="tabular" style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", marginTop: 4 }}>
                              {p.city}, {p.country} · {formatCurrency(p.price)}/night · {p.guestCount} guests
                            </div>
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => navigate(`/edit-listing/${p._id}`)}
                            >
                              <Edit3 size={14} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleTogglePropertyAvailability(p)}
                            >
                              {p.isAvailable ? <PauseCircle size={14} /> : <PlayCircle size={14} />}
                              {p.isAvailable ? "Pause" : "Resume"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteProperty(p._id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* HOST RESERVATIONS / REQUESTS */}
              {activeTab === "reservations" && (
                <div>
                  <h2 className="serif" style={{ fontSize: "1.6rem", marginBottom: 18 }}>
                    Incoming Booking Requests ({reservations.length})
                  </h2>
                  {reservations.length === 0 ? (
                    <div className="empty-state">
                      <h3>No incoming booking requests</h3>
                      <p>Requests submitted on your published residences will appear here for review.</p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                      {reservations.map((r) => (
                        <div key={r._id} className="panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 14, alignItems: "flex-start" }}>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                <span className={`badge badge-${r.status}`}>{r.status}</span>
                                <span className="tabular" style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                                  {formatDateShort(r.startDate)} → {formatDateShort(r.endDate)} ({r.nights} nights · {r.guests} guests)
                                </span>
                              </div>
                              <h3 className="serif" style={{ fontSize: "1.22rem" }}>
                                {r.listingId?.title || "Listing"}
                              </h3>
                              <div style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", marginTop: 4 }}>
                                Requested by <strong>{r.customerId?.firstName} {r.customerId?.lastName}</strong>
                              </div>
                              {r.message && (
                                <p style={{ marginTop: 8, fontSize: "0.88rem", color: "var(--ink-secondary)", fontStyle: "italic" }}>
                                  “{r.message}”
                                </p>
                              )}
                            </div>
                            <strong className="serif tabular" style={{ fontSize: "1.5rem", color: "var(--pine)" }}>
                              {formatCurrency(r.totalPrice)}
                            </strong>
                          </div>

                          {r.status === "pending" && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                              <input
                                className="input"
                                style={{ flex: "1 1 260px" }}
                                placeholder="Optional note to guest…"
                                value={noteDrafts[r._id] || ""}
                                onChange={(e) => setNoteDrafts((p) => ({ ...p, [r._id]: e.target.value }))}
                              />
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleBookingStatus(r._id, "accepted", noteDrafts[r._id] || "")}
                              >
                                <Check size={15} /> Accept
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleBookingStatus(r._id, "rejected", noteDrafts[r._id] || "")}
                              >
                                <X size={15} /> Decline
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* INQUIRIES */}
              {activeTab === "inquiries" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
                  <div>
                    <h2 className="serif" style={{ fontSize: "1.5rem", marginBottom: 14 }}>
                      Received Inquiries ({inquiries.received.length})
                    </h2>
                    {inquiries.received.length === 0 ? (
                      <div className="panel" style={{ color: "var(--ink-muted)" }}>
                        No guest inquiries received yet.
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {inquiries.received.map((inq) => (
                          <div key={inq._id} className="panel">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 8 }}>
                              <strong>{inq.subject}</strong>
                              <span className={`badge ${inq.status === "replied" ? "badge-accepted" : "badge-pending"}`}>
                                {inq.status}
                              </span>
                            </div>
                            <div style={{ fontSize: "0.84rem", color: "var(--ink-muted)", marginBottom: 8 }}>
                              From {inq.senderId?.firstName} {inq.senderId?.lastName} · {inq.listingId?.title}
                            </div>
                            <p style={{ fontSize: "0.92rem", color: "var(--ink-secondary)" }}>{inq.message}</p>

                            {inq.reply ? (
                              <div style={{ marginTop: 12, padding: 12, background: "var(--pine-soft)", borderRadius: "var(--radius-sm)", fontSize: "0.89rem" }}>
                                <strong>Your reply:</strong> {inq.reply}
                              </div>
                            ) : (
                              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                                <input
                                  className="input"
                                  placeholder="Write a helpful reply…"
                                  value={replyDrafts[inq._id] || ""}
                                  onChange={(e) => setReplyDrafts((p) => ({ ...p, [inq._id]: e.target.value }))}
                                />
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleReplyInquiry(inq._id)}
                                >
                                  Send Reply
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h2 className="serif" style={{ fontSize: "1.5rem", marginBottom: 14 }}>
                      Sent Inquiries ({inquiries.sent.length})
                    </h2>
                    {inquiries.sent.length === 0 ? (
                      <div className="panel" style={{ color: "var(--ink-muted)" }}>
                        Questions you send to hosts will appear here.
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {inquiries.sent.map((inq) => (
                          <div key={inq._id} className="panel">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 6 }}>
                              <strong>{inq.subject}</strong>
                              <span className={`badge ${inq.status === "replied" ? "badge-accepted" : "badge-pending"}`}>
                                {inq.status}
                              </span>
                            </div>
                            <div style={{ fontSize: "0.84rem", color: "var(--ink-muted)", marginBottom: 8 }}>
                              To {inq.hostId?.firstName} {inq.hostId?.lastName} · {inq.listingId?.title}
                            </div>
                            <p style={{ fontSize: "0.92rem", color: "var(--ink-secondary)" }}>{inq.message}</p>
                            {inq.reply && (
                              <div style={{ marginTop: 10, padding: 12, background: "var(--pine-soft)", borderRadius: "var(--radius-sm)", fontSize: "0.89rem" }}>
                                <strong>Host reply:</strong> {inq.reply}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PROFILE & SETTINGS */}
              {activeTab === "settings" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  <form className="panel" onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <h2 className="serif" style={{ fontSize: "1.45rem" }}>Profile Information</h2>
                    <div className="filter-row-2">
                      <div className="field">
                        <label className="field-label" htmlFor="prof-first">First name</label>
                        <input
                          id="prof-first"
                          className="input"
                          value={profileForm.firstName}
                          onChange={(e) => setProfileForm((p) => ({ ...p, firstName: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="field">
                        <label className="field-label" htmlFor="prof-last">Last name</label>
                        <input
                          id="prof-last"
                          className="input"
                          value={profileForm.lastName}
                          onChange={(e) => setProfileForm((p) => ({ ...p, lastName: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    <div className="filter-row-2">
                      <div className="field">
                        <label className="field-label" htmlFor="prof-loc">Location</label>
                        <input
                          id="prof-loc"
                          className="input"
                          placeholder="City, Country"
                          value={profileForm.location}
                          onChange={(e) => setProfileForm((p) => ({ ...p, location: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label className="field-label" htmlFor="prof-phone">Phone (optional)</label>
                        <input
                          id="prof-phone"
                          className="input"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label className="field-label" htmlFor="prof-bio">Short bio</label>
                      <textarea
                        id="prof-bio"
                        className="textarea"
                        placeholder="Tell guests or hosts a little about your style…"
                        value={profileForm.bio}
                        onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <span className="field-label">Profile photo</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <label htmlFor="prof-avatar" className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                          <Upload size={14} /> {avatarFile ? avatarFile.name : "Upload new photo"}
                        </label>
                        <input
                          id="prof-avatar"
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          style={{ display: "none" }}
                          onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                        />
                      </div>
                    </div>
                    <div>
                      <button type="submit" className="btn btn-primary">Save Profile</button>
                    </div>
                  </form>

                  <form className="panel" onSubmit={handleChangePassword} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <h2 className="serif" style={{ fontSize: "1.45rem" }}>Security &amp; Password</h2>
                    <div className="filter-row-2">
                      <div className="field">
                        <label className="field-label" htmlFor="pwd-curr">Current password</label>
                        <input
                          id="pwd-curr"
                          type="password"
                          className="input"
                          value={pwdForm.currentPassword}
                          onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="field">
                        <label className="field-label" htmlFor="pwd-new">New password</label>
                        <input
                          id="pwd-new"
                          type="password"
                          className="input"
                          minLength={6}
                          value={pwdForm.newPassword}
                          onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <button type="submit" className="btn btn-dark">Update Password</button>
                    </div>
                  </form>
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

export default DashboardPage;
