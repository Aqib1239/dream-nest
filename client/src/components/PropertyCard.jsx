import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Heart,
  Scale,
  ChevronLeft,
  ChevronRight,
  MapPin,
  BedDouble,
  Bath,
  Users,
} from "lucide-react";
import {
  apiRequest,
  FALLBACK_IMAGE,
  formatCurrency,
  getAssetUrl,
  isSavedInList,
} from "../utils/api";
import { setWishList, toggleCompareId, showToast } from "../redux/state";

const PropertyCard = ({ listing, layout = "grid", matchInfo = null }) => {
  const [idx, setIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  const user = useSelector((state) => state.user);
  const token = useSelector((state) => state.token);
  const compareIds = useSelector((state) => state.compareIds || []);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  if (!listing) return null;

  const photos =
    Array.isArray(listing.listingPhotoPaths) && listing.listingPhotoPaths.length > 0
      ? listing.listingPhotoPaths
      : [FALLBACK_IMAGE];

  const isSaved = isSavedInList(user?.wishList, listing._id);
  const isCompared = compareIds.includes(listing._id);
  const creatorId =
    typeof listing.creator === "string" ? listing.creator : listing.creator?._id;
  const isOwner = Boolean(user?._id && creatorId && user._id === creatorId);

  const handleToggleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || !token) {
      dispatch(showToast({ message: "Sign in to save residences to your wishlist.", tone: "info" }));
      navigate("/login");
      return;
    }
    if (isOwner) {
      dispatch(showToast({ message: "This is one of your own listings.", tone: "info" }));
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const data = await apiRequest(`/users/${user._id}/${listing._id}`, {
        method: "PATCH",
        token,
      });
      dispatch(setWishList(data.wishList));
      dispatch(
        showToast({
          message: data.saved ? "Saved to your wishlist." : "Removed from wishlist.",
          tone: "success",
        })
      );
    } catch (err) {
      dispatch(showToast({ message: err.message, tone: "error" }));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isCompared && compareIds.length >= 4) {
      dispatch(
        showToast({
          message: "You can compare up to 4 residences side by side.",
          tone: "info",
        })
      );
      return;
    }
    dispatch(toggleCompareId(listing._id));
    dispatch(
      showToast({
        message: isCompared ? "Removed from comparison." : "Added to Compare view.",
        tone: "info",
      })
    );
  };

  const prev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIdx((p) => (p - 1 + photos.length) % photos.length);
  };

  const next = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIdx((p) => (p + 1) % photos.length);
  };

  return (
    <article className={`property-card ${layout === "list" ? "list-layout" : ""}`}>
      <Link to={`/properties/${listing._id}`} className="card-media" aria-label={listing.title}>
        <div
          className="card-slider-track"
          style={{ transform: `translateX(-${idx * 100}%)` }}
        >
          {photos.map((photo, i) => (
            <div key={i} className="card-slide">
              <img
                src={getAssetUrl(photo)}
                alt={`${listing.title} photo ${i + 1}`}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_IMAGE;
                }}
              />
            </div>
          ))}
        </div>

        <span className="card-category-tag">
          {matchInfo ? `${matchInfo.matchPercent}% match` : listing.category}
        </span>

        <div className="card-media-actions">
          <button
            type="button"
            className={`card-icon-btn ${isCompared ? "compared" : ""}`}
            onClick={handleToggleCompare}
            aria-label={isCompared ? "Remove from comparison" : "Add to comparison"}
            title={isCompared ? "Remove from compare" : "Compare property"}
          >
            <Scale size={15} />
          </button>
          <button
            type="button"
            className={`card-icon-btn ${isSaved ? "saved" : ""}`}
            onClick={handleToggleSave}
            aria-label={isSaved ? "Remove from saved" : "Save property"}
            title={isSaved ? "Saved" : "Save property"}
            disabled={saving}
          >
            <Heart size={15} fill={isSaved ? "currentColor" : "none"} />
          </button>
        </div>

        {photos.length > 1 && (
          <>
            <button type="button" className="card-nav-btn prev" onClick={prev} aria-label="Previous photo">
              <ChevronLeft size={16} />
            </button>
            <button type="button" className="card-nav-btn next" onClick={next} aria-label="Next photo">
              <ChevronRight size={16} />
            </button>
            <div className="card-dots">
              {photos.slice(0, 5).map((_, d) => (
                <span key={d} className={`card-dot ${d === idx ? "active" : ""}`} />
              ))}
            </div>
          </>
        )}
      </Link>

      <Link to={`/properties/${listing._id}`} className="card-body">
        <div className="card-location">
          <MapPin size={13} />
          <span>
            {listing.city}
            {listing.country ? `, ${listing.country}` : ""}
          </span>
        </div>

        <h3 className="card-title">{listing.title}</h3>

        <p className="card-highlight">{listing.highlight || listing.description}</p>

        <div className="card-specs tabular">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <BedDouble size={14} />
            {listing.bedroomCount === 0 ? "Studio" : `${listing.bedroomCount} bd`}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Bath size={14} />
            {listing.bathroomCount} ba
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Users size={14} />
            {listing.guestCount} guests
          </span>
          {listing.areaSqFt ? <span>{listing.areaSqFt.toLocaleString()} sq ft</span> : null}
        </div>

        {matchInfo?.matchReasons?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
            {matchInfo.matchReasons.slice(0, 3).map((reason) => (
              <span key={reason} className="badge badge-pine">
                {reason}
              </span>
            ))}
          </div>
        )}

        <div className="card-footer">
          <div className="card-price">
            {formatCurrency(listing.price)} <span>/ night</span>
          </div>
          <span className="card-type">{listing.type}</span>
        </div>
      </Link>
    </article>
  );
};

export default PropertyCard;
