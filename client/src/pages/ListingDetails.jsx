import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  MapPin,
  BedDouble,
  Bath,
  Users,
  Maximize2,
  Heart,
  Scale,
  X,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Compass,
  FolderPlus,
  Edit3,
  ArrowLeft,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import PropertyCard from "../components/PropertyCard";
import DateRangePicker from "../components/DateRangePicker";
import { getFacilityIcon } from "../data";
import {
  apiRequest,
  FALLBACK_IMAGE,
  formatCurrency,
  formatDateShort,
  getAssetUrl,
  getInitials,
  isSavedInList,
  normalizeAmenitiesList,
} from "../utils/api";
import { setWishList, setCollections, toggleCompareId, showToast } from "../redux/state";

const ListingDetails = () => {
  const { listingId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const user = useSelector((state) => state.user);
  const token = useSelector((state) => state.token);
  const compareIds = useSelector((state) => state.compareIds || []);

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lightboxIdx, setLightboxIdx] = useState(null);

  // Booking form
  const [dates, setDates] = useState({ startDate: "", endDate: "" });
  const [guests, setGuests] = useState(2);
  const [bookingMessage, setBookingMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");

  // Inquiry modal
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquirySubject, setInquirySubject] = useState("Question about this residence");
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [inquiryBusy, setInquiryBusy] = useState(false);

  // Collection modal
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [collectionsBusy, setCollectionsBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await apiRequest(`/properties/${listingId}`);
        if (active) {
          setListing(data);
          setGuests(Math.min(2, data.guestCount || 1));
        }
      } catch (err) {
        if (active) setError(err.message || "Property not found.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [listingId]);

  const photos = listing?.listingPhotoPaths?.length
    ? listing.listingPhotoPaths
    : [FALLBACK_IMAGE];

  const amenities = normalizeAmenitiesList(listing?.amenities);
  const creator = listing?.creator;
  const creatorId = typeof creator === "string" ? creator : creator?._id;
  const isOwner = Boolean(user?._id && creatorId && user._id === creatorId);
  const isSaved = isSavedInList(user?.wishList, listing?._id);
  const isCompared = listing ? compareIds.includes(listing._id) : false;

  const nights =
    dates.startDate && dates.endDate
      ? Math.max(
          0,
          Math.round(
            (new Date(`${dates.endDate}T00:00:00Z`) -
              new Date(`${dates.startDate}T00:00:00Z`)) /
              (1000 * 60 * 60 * 24)
          )
        )
      : 0;

  const handleToggleSave = async () => {
    if (!user || !token) {
      navigate("/login");
      return;
    }
    try {
      const data = await apiRequest(`/users/${user._id}/${listing._id}`, {
        method: "PATCH",
        token,
      });
      dispatch(setWishList(data.wishList));
      dispatch(showToast({ message: data.message, tone: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  const handleOpenCollections = async () => {
    if (!user || !token) {
      navigate("/login");
      return;
    }
    setCollectionOpen(true);
    try {
      const data = await apiRequest(`/users/${user._id}/collections`, { token });
      dispatch(setCollections(data.collections));
    } catch {
      // keep existing state
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    setCollectionsBusy(true);
    try {
      const created = await apiRequest(`/users/${user._id}/collections`, {
        method: "POST",
        token,
        body: { name: newCollectionName.trim() },
      });
      const addedCol = created.collections[created.collections.length - 1];
      if (addedCol) {
        const updated = await apiRequest(`/users/${user._id}/collections/${addedCol._id}`, {
          method: "PATCH",
          token,
          body: { listingId: listing._id, action: "add" },
        });
        dispatch(setCollections(updated.collections));
      } else {
        dispatch(setCollections(created.collections));
      }
      setNewCollectionName("");
      dispatch(showToast({ message: "Added to new collection.", tone: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    } finally {
      setCollectionsBusy(false);
    }
  };

  const handleToggleInCollection = async (colId) => {
    try {
      const data = await apiRequest(`/users/${user._id}/collections/${colId}`, {
        method: "PATCH",
        token,
        body: { listingId: listing._id, action: "toggle" },
      });
      dispatch(setCollections(data.collections));
      dispatch(showToast({ message: "Collection updated.", tone: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingError("");
    if (!user || !token) {
      dispatch(showToast({ message: "Please sign in to submit a booking request.", tone: "info" }));
      navigate("/login");
      return;
    }
    if (!dates.startDate || !dates.endDate || nights < 1) {
      setBookingError("Select check-in and check-out dates (at least 1 night).");
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest("/bookings/create", {
        method: "POST",
        token,
        body: {
          listingId: listing._id,
          startDate: dates.startDate,
          endDate: dates.endDate,
          guests,
          message: bookingMessage,
        },
      });
      dispatch(
        showToast({
          message: "Booking request sent to host! Track its status in your dashboard.",
          tone: "success",
        })
      );
      navigate("/dashboard?tab=trips");
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendInquiry = async (e) => {
    e.preventDefault();
    if (!user || !token) {
      navigate("/login");
      return;
    }
    setInquiryBusy(true);
    try {
      await apiRequest("/inquiries", {
        method: "POST",
        token,
        body: {
          listingId: listing._id,
          subject: inquirySubject,
          message: inquiryMessage,
        },
      });
      setInquiryOpen(false);
      setInquiryMessage("");
      dispatch(showToast({ message: "Inquiry sent to the property owner.", tone: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    } finally {
      setInquiryBusy(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container" style={{ paddingBlock: 48 }}>
          <div className="skeleton" style={{ height: 42, width: "55%", marginBottom: 16 }} />
          <div className="skeleton" style={{ height: 460, borderRadius: "var(--radius-lg)" }} />
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div>
        <Navbar />
        <div className="container" style={{ paddingBlock: 80 }}>
          <div className="empty-state">
            <h3>Property unavailable</h3>
            <p>{error || "We could not find this residence."}</p>
            <Link to="/discover" className="btn btn-primary">
              Back to Discover
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div>
      <Navbar />

      <div className="container" style={{ paddingBlock: "28px 88px" }}>
        <Link to="/discover" className="btn btn-ghost btn-sm" style={{ marginBottom: 16, marginLeft: -12 }}>
          <ArrowLeft size={16} /> Back to discovery
        </Link>

        {/* TITLE & ACTIONS */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 20,
            marginBottom: 22,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span className="badge badge-pine">{listing.category}</span>
              {!listing.isAvailable && <span className="badge badge-paused">Currently paused</span>}
            </div>
            <h1 className="section-title" style={{ fontSize: "clamp(1.9rem, 3.4vw, 2.85rem)" }}>
              {listing.title}
            </h1>
            <p
              style={{
                marginTop: 8,
                color: "var(--ink-secondary)",
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: "0.96rem",
              }}
            >
              <MapPin size={16} />
              {[listing.neighborhood, listing.city, listing.province, listing.country]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button
              type="button"
              className={`btn btn-sm ${isCompared ? "btn-dark" : "btn-outline"}`}
              onClick={() => {
                dispatch(toggleCompareId(listing._id));
                dispatch(
                  showToast({
                    message: isCompared ? "Removed from comparison." : "Added to Compare view.",
                    tone: "info",
                  })
                );
              }}
            >
              <Scale size={15} /> {isCompared ? "In Compare" : "Compare"}
            </button>
            {!isOwner && (
              <>
                <button
                  type="button"
                  className={`btn btn-sm ${isSaved ? "btn-primary" : "btn-outline"}`}
                  onClick={handleToggleSave}
                >
                  <Heart size={15} fill={isSaved ? "currentColor" : "none"} />
                  {isSaved ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={handleOpenCollections}
                >
                  <FolderPlus size={15} /> Collection
                </button>
              </>
            )}
            {isOwner && (
              <Link to={`/edit-listing/${listing._id}`} className="btn btn-sm btn-primary">
                <Edit3 size={15} /> Edit Listing
              </Link>
            )}
          </div>
        </div>

        {/* EDITORIAL PHOTO GALLERY */}
        <div className={`gallery-grid ${photos.length === 1 ? "single" : ""}`}>
          <img
            src={getAssetUrl(photos[0])}
            alt={listing.title}
            className="gallery-main"
            onClick={() => setLightboxIdx(0)}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
          />
          {photos.length > 1 && (
            <div
              className={`gallery-side ${
                photos.length === 2
                  ? "two-only"
                  : photos.length === 3
                  ? "three-total"
                  : photos.length === 4
                  ? "four-total"
                  : ""
              }`}
            >
              {photos.slice(1, 5).map((photo, i) => (
                <img
                  key={i}
                  src={getAssetUrl(photo)}
                  alt={`${listing.title} interior ${i + 2}`}
                  onClick={() => setLightboxIdx(i + 1)}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_IMAGE;
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* MAIN SPLIT CONTENT */}
        <div className="details-layout">
          <div>
            <h2 className="serif" style={{ fontSize: "1.55rem" }}>
              {listing.type} in {listing.city}
            </h2>

            <div className="spec-bar tabular">
              <div className="spec-item">
                <Users size={17} /> {listing.guestCount} guests max
              </div>
              <div className="spec-item">
                <BedDouble size={17} />
                {listing.bedroomCount === 0
                  ? "Studio layout"
                  : `${listing.bedroomCount} bedroom${listing.bedroomCount === 1 ? "" : "s"}`}
              </div>
              <div className="spec-item">
                <Bath size={17} /> {listing.bathroomCount} bathroom{listing.bathroomCount === 1 ? "" : "s"}
              </div>
              {listing.areaSqFt && (
                <div className="spec-item">
                  <Maximize2 size={17} /> {listing.areaSqFt.toLocaleString()} sq ft
                </div>
              )}
            </div>

            {/* ARCHITECTURAL HIGHLIGHT */}
            <div
              style={{
                background: "var(--pine-soft)",
                borderRadius: "var(--radius-md)",
                padding: "20px 22px",
                marginBottom: 28,
              }}
            >
              <h3 className="serif" style={{ fontSize: "1.18rem", color: "var(--pine)" }}>
                {listing.highlight}
              </h3>
              <p style={{ marginTop: 6, color: "var(--ink-secondary)", fontSize: "0.94rem" }}>
                {listing.highlightDesc}
              </p>
            </div>

            {/* DESCRIPTION */}
            <section style={{ marginBottom: 34 }}>
              <h3 className="serif" style={{ fontSize: "1.35rem", marginBottom: 10 }}>
                About this residence
              </h3>
              <p style={{ color: "var(--ink-secondary)", lineHeight: 1.75, maxWidth: "68ch" }}>
                {listing.description}
              </p>

              {listing.lifestyleTags?.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 18 }}>
                  {listing.lifestyleTags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/discover?search=${encodeURIComponent(tag)}`}
                      className="chip"
                      style={{ padding: "5px 12px", fontSize: "0.8rem" }}
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* AMENITIES */}
            <section style={{ marginBottom: 34 }}>
              <h3 className="serif" style={{ fontSize: "1.35rem" }}>
                Amenities &amp; Living Details
              </h3>
              {amenities.length > 0 ? (
                <div className="amenities-grid">
                  {amenities.map((item) => {
                    const Icon = getFacilityIcon(item);
                    return (
                      <div key={item} className="amenity-item">
                        <Icon size={18} color="var(--pine)" />
                        <span>{item}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p style={{ color: "var(--ink-muted)", marginTop: 8 }}>
                  No amenities listed yet for this residence.
                </p>
              )}
            </section>

            {/* NEIGHBORHOOD & NEARBY */}
            {listing.nearbyHighlights?.length > 0 && (
              <section style={{ marginBottom: 34 }}>
                <h3 className="serif" style={{ fontSize: "1.35rem", marginBottom: 12 }}>
                  Around the Neighborhood
                </h3>
                <div
                  className="panel"
                  style={{ display: "flex", flexDirection: "column", gap: 12 }}
                >
                  <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--ink)" }}>
                    {listing.streetAddress}
                    {listing.aptSuite ? `, ${listing.aptSuite}` : ""} · {listing.city}, {listing.province}
                  </div>
                  {listing.nearbyHighlights.map((note) => (
                    <div
                      key={note}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        color: "var(--ink-secondary)",
                        fontSize: "0.92rem",
                      }}
                    >
                      <Compass size={16} color="var(--bronze)" style={{ flexShrink: 0 }} />
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* HOST PROFILE */}
            {creator && typeof creator === "object" && (
              <section className="panel" style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                  {creator.profileImagePath ? (
                    <img
                      src={getAssetUrl(creator.profileImagePath)}
                      alt={`${creator.firstName} ${creator.lastName}`}
                      style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: "50%",
                        background: "var(--pine)",
                        color: "#FFFFFF",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 700,
                        fontSize: "1.1rem",
                      }}
                    >
                      {getInitials(creator.firstName, creator.lastName)}
                    </div>
                  )}
                  <div>
                    <h3 className="serif" style={{ fontSize: "1.25rem" }}>
                      Hosted by {creator.firstName} {creator.lastName}
                    </h3>
                    {creator.location && (
                      <div style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>{creator.location}</div>
                    )}
                    {creator.bio && (
                      <p style={{ marginTop: 6, fontSize: "0.88rem", color: "var(--ink-secondary)", maxWidth: "46ch" }}>
                        {creator.bio}
                      </p>
                    )}
                  </div>
                </div>

                {!isOwner && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => (user ? setInquiryOpen(true) : navigate("/login"))}
                  >
                    <MessageSquare size={15} /> Message Host
                  </button>
                )}
              </section>
            )}
          </div>

          {/* STICKY BOOKING REQUEST CARD */}
          <aside className="booking-panel">
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 18 }}>
              <div>
                <span className="serif tabular" style={{ fontSize: "1.9rem" }}>
                  {formatCurrency(listing.price)}
                </span>
                <span style={{ color: "var(--ink-muted)", fontSize: "0.9rem" }}> / night</span>
              </div>
              <span className="badge badge-pine">Request to stay</span>
            </div>

            {isOwner ? (
              <div className="alert alert-info" style={{ flexDirection: "column", gap: 10 }}>
                <span>You own this listing. Review incoming requests from your host dashboard.</span>
                <Link to="/dashboard?tab=reservations" className="btn btn-primary btn-sm">
                  View Host Requests
                </Link>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <DateRangePicker
                  startDate={dates.startDate}
                  endDate={dates.endDate}
                  onChange={setDates}
                  bookedDates={listing.bookedDates || []}
                />

                <div className="filter-row-2">
                  <div className="field">
                    <span className="field-label">Check-in</span>
                    <div className="input" style={{ background: "var(--bg-page)", fontSize: "0.85rem" }}>
                      {dates.startDate ? formatDateShort(dates.startDate) : "Select date"}
                    </div>
                  </div>
                  <div className="field">
                    <span className="field-label">Check-out</span>
                    <div className="input" style={{ background: "var(--bg-page)", fontSize: "0.85rem" }}>
                      {dates.endDate ? formatDateShort(dates.endDate) : "Select date"}
                    </div>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="booking-guests" className="field-label">
                    Guests (max {listing.guestCount})
                  </label>
                  <select
                    id="booking-guests"
                    className="select"
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                  >
                    {Array.from({ length: listing.guestCount }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "guest" : "guests"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="booking-note" className="field-label">
                    Note to host (optional)
                  </label>
                  <textarea
                    id="booking-note"
                    className="textarea"
                    style={{ minHeight: 74 }}
                    placeholder="Share a quick hello or arrival window…"
                    value={bookingMessage}
                    onChange={(e) => setBookingMessage(e.target.value)}
                  />
                </div>

                {nights > 0 && (
                  <div
                    className="tabular"
                    style={{
                      padding: "14px 0",
                      borderTop: "1px solid var(--border)",
                      borderBottom: "1px solid var(--border)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      fontSize: "0.92rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink-secondary)" }}>
                      <span>
                        {formatCurrency(listing.price)} × {nights} night{nights === 1 ? "" : "s"}
                      </span>
                      <span>{formatCurrency(listing.price * nights)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "1.02rem" }}>
                      <span>Estimated Total</span>
                      <span>{formatCurrency(listing.price * nights)}</span>
                    </div>
                  </div>
                )}

                {bookingError && <div className="alert alert-error">{bookingError}</div>}

                <button
                  type="submit"
                  className="btn btn-primary btn-lg btn-block"
                  disabled={submitting || !listing.isAvailable}
                >
                  {!listing.isAvailable
                    ? "Unavailable"
                    : submitting
                    ? "Sending Request…"
                    : user
                    ? "Send Booking Request"
                    : "Sign In to Request"}
                </button>
                <p style={{ fontSize: "0.78rem", color: "var(--ink-muted)", textAlign: "center" }}>
                  Total price is verified by the server. Requests stay pending until the host confirms.
                </p>
              </form>
            )}
          </aside>
        </div>

        {/* SIMILAR PROPERTIES */}
        {listing.similar?.length > 0 && (
          <section style={{ marginTop: 72 }}>
            <h2 className="section-title" style={{ marginBottom: 24 }}>
              Similar Residences
            </h2>
            <div className="property-grid">
              {listing.similar.map((sim) => (
                <PropertyCard key={sim._id} listing={sim} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* LIGHTBOX */}
      {lightboxIdx !== null && (
        <div className="lightbox" onClick={() => setLightboxIdx(null)}>
          <button
            type="button"
            aria-label="Close gallery"
            onClick={() => setLightboxIdx(null)}
            style={{
              position: "absolute",
              top: 20,
              right: 24,
              background: "rgba(255,255,255,0.14)",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "50%",
              width: 42,
              height: 42,
              display: "grid",
              placeItems: "center",
            }}
          >
            <X size={22} />
          </button>
          <img
            src={getAssetUrl(photos[lightboxIdx])}
            alt={`${listing.title} ${lightboxIdx + 1}`}
            onClick={(e) => e.stopPropagation()}
          />
          {photos.length > 1 && (
            <div style={{ display: "flex", gap: 16, marginTop: 18 }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ color: "#FFFFFF", borderColor: "rgba(255,255,255,0.4)" }}
                onClick={() => setLightboxIdx((p) => (p - 1 + photos.length) % photos.length)}
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <span style={{ color: "#FFFFFF", fontSize: "0.9rem", alignSelf: "center" }} className="tabular">
                {lightboxIdx + 1} / {photos.length}
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ color: "#FFFFFF", borderColor: "rgba(255,255,255,0.4)" }}
                onClick={() => setLightboxIdx((p) => (p + 1) % photos.length)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* INQUIRY MODAL */}
      {inquiryOpen && (
        <div className="modal-backdrop" onClick={() => setInquiryOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="serif" style={{ fontSize: "1.45rem", marginBottom: 6 }}>
              Message {creator?.firstName || "Host"}
            </h3>
            <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", marginBottom: 18 }}>
              Ask about {listing.title}, long-stay availability, workspace setup, or neighborhood tips.
            </p>
            <form onSubmit={handleSendInquiry} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="field">
                <label className="field-label" htmlFor="inq-sub">Subject</label>
                <input
                  id="inq-sub"
                  className="input"
                  value={inquirySubject}
                  onChange={(e) => setInquirySubject(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="inq-msg">Message</label>
                <textarea
                  id="inq-msg"
                  className="textarea"
                  placeholder="Write your question…"
                  value={inquiryMessage}
                  onChange={(e) => setInquiryMessage(e.target.value)}
                  required
                  minLength={5}
                />
              </div>
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-outline" onClick={() => setInquiryOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={inquiryBusy}>
                  {inquiryBusy ? "Sending…" : "Send Inquiry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SAVE TO COLLECTION MODAL */}
      {collectionOpen && (
        <div className="modal-backdrop" onClick={() => setCollectionOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="serif" style={{ fontSize: "1.45rem", marginBottom: 6 }}>
              Save to a Collection
            </h3>
            <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", marginBottom: 18 }}>
              Organize favorite stays into custom boards like “Coastal Escape” or “Winter Workcation”.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
              {(user?.collections || []).map((col) => {
                const inCol = (col.listings || []).some(
                  (l) => (typeof l === "string" ? l : l?._id) === listing._id
                );
                return (
                  <button
                    key={col._id}
                    type="button"
                    onClick={() => handleToggleInCollection(col._id)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "12px 14px",
                      borderRadius: "var(--radius-sm)",
                      border: `1px solid ${inCol ? "var(--pine)" : "var(--border)"}`,
                      background: inCol ? "var(--pine-soft)" : "var(--bg-surface)",
                      fontWeight: 600,
                      fontSize: "0.92rem",
                    }}
                  >
                    <span>{col.name}</span>
                    <span className="badge badge-pine">{inCol ? "Added" : "Add"}</span>
                  </button>
                );
              })}
              {(!user?.collections || user.collections.length === 0) && (
                <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)" }}>
                  No collections yet — create your first one below.
                </p>
              )}
            </div>

            <form onSubmit={handleCreateCollection} style={{ display: "flex", gap: 8 }}>
              <input
                className="input"
                placeholder="New collection name…"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={collectionsBusy}>
                Create
              </button>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default ListingDetails;
