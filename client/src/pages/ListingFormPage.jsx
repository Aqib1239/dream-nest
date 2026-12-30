import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { ImagePlus, Minus, Plus, Trash2, ArrowLeft } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { categories, facilities, lifestyleTagOptions, propertyTypes } from "../data";
import { apiRequest, getAssetUrl, normalizeAmenitiesList } from "../utils/api";
import { showToast } from "../redux/state";

const Counter = ({ label, value, min = 1, max = 30, onChange }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "12px 16px",
      border: "1px solid var(--border)",
      borderRadius: "var(--radius-sm)",
      background: "var(--bg-page)",
    }}
  >
    <span style={{ fontWeight: 600, fontSize: "0.92rem" }}>{label}</span>
    <div className="stepper">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Decrease ${label}`}>
        <Minus size={14} />
      </button>
      <span className="tabular" style={{ minWidth: 22, textAlign: "center", fontWeight: 700 }}>
        {value}
      </span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Increase ${label}`}>
        <Plus size={14} />
      </button>
    </div>
  </div>
);

const ListingFormPage = () => {
  const { listingId } = useParams();
  const isEdit = Boolean(listingId);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const token = useSelector((state) => state.token);
  const user = useSelector((state) => state.user);

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [category, setCategory] = useState("Luxury");
  const [type, setType] = useState("An entire place");
  const [isAvailable, setIsAvailable] = useState(true);

  const [location, setLocation] = useState({
    streetAddress: "",
    aptSuite: "",
    neighborhood: "",
    city: "",
    province: "",
    country: "",
  });

  const [counts, setCounts] = useState({
    guestCount: 2,
    bedroomCount: 1,
    bedCount: 1,
    bathroomCount: 1,
  });

  const [amenities, setAmenities] = useState(["Wifi"]);
  const [lifestyleTags, setLifestyleTags] = useState([]);
  const [nearbyText, setNearbyText] = useState("");

  const [copy, setCopy] = useState({
    title: "",
    description: "",
    highlight: "",
    highlightDesc: "",
    price: 180,
    areaSqFt: "",
  });

  // Unified photo items: { id, kind: "existing" | "new", path?, file?, preview }
  const [photoItems, setPhotoItems] = useState([]);

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    const loadExisting = async () => {
      try {
        const data = await apiRequest(`/properties/${listingId}`);
        if (!active) return;
        const creatorId = typeof data.creator === "string" ? data.creator : data.creator?._id;
        if (creatorId && user?._id && creatorId !== user._id && user.role !== "admin") {
          setError("You can only edit your own listings.");
          setLoading(false);
          return;
        }
        setCategory(data.category || "Luxury");
        setType(data.type || "An entire place");
        setIsAvailable(data.isAvailable !== false);
        setLocation({
          streetAddress: data.streetAddress || "",
          aptSuite: data.aptSuite || "",
          neighborhood: data.neighborhood || "",
          city: data.city || "",
          province: data.province || "",
          country: data.country || "",
        });
        setCounts({
          guestCount: data.guestCount || 2,
          bedroomCount: data.bedroomCount ?? 1,
          bedCount: data.bedCount || 1,
          bathroomCount: data.bathroomCount || 1,
        });
        setAmenities(normalizeAmenitiesList(data.amenities));
        setLifestyleTags(Array.isArray(data.lifestyleTags) ? data.lifestyleTags : []);
        setNearbyText((data.nearbyHighlights || []).join("\n"));
        setCopy({
          title: data.title || "",
          description: data.description || "",
          highlight: data.highlight || "",
          highlightDesc: data.highlightDesc || "",
          price: data.price || 180,
          areaSqFt: data.areaSqFt || "",
        });
        setPhotoItems(
          (data.listingPhotoPaths || []).map((p, idx) => ({
            id: `existing-${idx}-${p}`,
            kind: "existing",
            path: p,
            preview: getAssetUrl(p),
          }))
        );
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadExisting();
    return () => {
      active = false;
    };
  }, [isEdit, listingId, user?._id, user?.role]);

  const handleUploadPhotos = (e) => {
    const files = Array.from(e.target.files || []);
    const remaining = Math.max(0, 10 - photoItems.length);
    const added = files.slice(0, remaining).map((file, idx) => ({
      id: `new-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      kind: "new",
      file,
      preview: URL.createObjectURL(file),
    }));
    setPhotoItems((prev) => [...prev, ...added]);
    e.target.value = "";
  };

  const handleRemovePhoto = (id) => {
    setPhotoItems((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.kind === "new" && target.preview) {
        URL.revokeObjectURL(target.preview);
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(photoItems);
    const [moved] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, moved);
    setPhotoItems(items);
  };

  const toggleItem = (setter, value) => {
    setter((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (photoItems.length === 0) {
      setError("Please add at least one photograph of your residence.");
      return;
    }
    if (!Number(copy.price) || Number(copy.price) < 1) {
      setError("Please set a valid nightly rate.");
      return;
    }

    setSubmitting(true);
    try {
      const form = new FormData();
      form.append("category", category);
      form.append("type", type);
      form.append("isAvailable", String(isAvailable));
      Object.entries(location).forEach(([k, v]) => form.append(k, v.trim()));
      Object.entries(counts).forEach(([k, v]) => form.append(k, String(v)));
      form.append("amenities", JSON.stringify(amenities));
      form.append("lifestyleTags", JSON.stringify(lifestyleTags));
      form.append(
        "nearbyHighlights",
        JSON.stringify(
          nearbyText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );
      form.append("title", copy.title.trim());
      form.append("description", copy.description.trim());
      form.append("highlight", copy.highlight.trim());
      form.append("highlightDesc", copy.highlightDesc.trim());
      form.append("price", String(copy.price));
      if (copy.areaSqFt) form.append("areaSqFt", String(copy.areaSqFt));

      if (isEdit) {
        const keptExisting = photoItems.filter((p) => p.kind === "existing").map((p) => p.path);
        form.append("existingPhotos", JSON.stringify(keptExisting));
      }
      photoItems
        .filter((p) => p.kind === "new" && p.file)
        .forEach((p) => form.append("listingPhotos", p.file));

      const data = await apiRequest(isEdit ? `/properties/${listingId}` : "/properties/create", {
        method: isEdit ? "PATCH" : "POST",
        token,
        body: form,
        isFormData: true,
      });

      dispatch(
        showToast({
          message: isEdit ? "Residence updated successfully." : "Residence published to Dream Nest!",
          tone: "success",
        })
      );
      navigate(`/properties/${data._id}`);
    } catch (err) {
      setError(err.message || "Failed to save residence.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="container" style={{ paddingBlock: 60 }}>
          <div className="skeleton" style={{ height: 420 }} />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div>
      <Navbar />

      <div className="page-hero-band">
        <div className="container">
          <Link to="/dashboard?tab=properties" className="btn btn-ghost btn-sm" style={{ marginLeft: -12, marginBottom: 10 }}>
            <ArrowLeft size={16} /> Back to My Listings
          </Link>
          <h1 className="section-title">
            {isEdit ? "Edit Residence" : "Publish a Residence"}
          </h1>
          <p className="section-subtitle">
            Present your space clearly with rich specifications, amenities, nearby highlights, and ordered photography.
          </p>
        </div>
      </div>

      <div className="container" style={{ paddingBlock: "36px 88px", maxWidth: 960 }}>
        {error && <div className="alert alert-error" style={{ marginBottom: 22 }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          {/* STEP 1 */}
          <div className="form-section-card">
            <h2>Category &amp; Space Type</h2>
            <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)" }}>
              Choose the architectural setting and access level guests will receive.
            </p>

            <div className="selectable-grid">
              {categories
                .filter((c) => c.label !== "All")
                .map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      type="button"
                      key={cat.label}
                      className={`selectable-tile ${category === cat.label ? "active" : ""}`}
                      onClick={() => setCategory(cat.label)}
                    >
                      <Icon size={20} />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginTop: 22 }}>
              {propertyTypes.map((pt) => {
                const Icon = pt.icon;
                return (
                  <button
                    type="button"
                    key={pt.name}
                    className={`selectable-tile ${type === pt.name ? "active" : ""}`}
                    onClick={() => setType(pt.name)}
                    style={{ gap: 6 }}
                  >
                    <Icon size={20} />
                    <strong>{pt.name}</strong>
                    <span style={{ fontSize: "0.8rem", fontWeight: 400, color: "var(--ink-secondary)" }}>
                      {pt.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 2 */}
          <div className="form-section-card">
            <h2>Location &amp; Capacity</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14, marginTop: 18 }}>
              <div className="field" style={{ gridColumn: "1 / -1" }}>
                <label className="field-label" htmlFor="loc-street">Street address *</label>
                <input
                  id="loc-street"
                  className="input"
                  value={location.streetAddress}
                  onChange={(e) => setLocation((p) => ({ ...p, streetAddress: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="loc-apt">Apt / Suite (optional)</label>
                <input
                  id="loc-apt"
                  className="input"
                  value={location.aptSuite}
                  onChange={(e) => setLocation((p) => ({ ...p, aptSuite: e.target.value }))}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="loc-hood">Neighborhood (optional)</label>
                <input
                  id="loc-hood"
                  className="input"
                  value={location.neighborhood}
                  onChange={(e) => setLocation((p) => ({ ...p, neighborhood: e.target.value }))}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="loc-city">City *</label>
                <input
                  id="loc-city"
                  className="input"
                  value={location.city}
                  onChange={(e) => setLocation((p) => ({ ...p, city: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="loc-prov">State / Province *</label>
                <input
                  id="loc-prov"
                  className="input"
                  value={location.province}
                  onChange={(e) => setLocation((p) => ({ ...p, province: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="loc-country">Country *</label>
                <input
                  id="loc-country"
                  className="input"
                  value={location.country}
                  onChange={(e) => setLocation((p) => ({ ...p, country: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12, marginTop: 22 }}>
              <Counter label="Guests" value={counts.guestCount} min={1} onChange={(v) => setCounts((p) => ({ ...p, guestCount: v }))} />
              <Counter label="Bedrooms (0 = Studio)" value={counts.bedroomCount} min={0} onChange={(v) => setCounts((p) => ({ ...p, bedroomCount: v }))} />
              <Counter label="Beds" value={counts.bedCount} min={1} onChange={(v) => setCounts((p) => ({ ...p, bedCount: v }))} />
              <Counter label="Bathrooms" value={counts.bathroomCount} min={1} onChange={(v) => setCounts((p) => ({ ...p, bathroomCount: v }))} />
            </div>
          </div>

          {/* STEP 3 */}
          <div className="form-section-card">
            <h2>Amenities &amp; Lifestyle</h2>
            <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)" }}>
              Accurate amenities help travelers filter and match via the Smart Concierge.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
              {facilities.map((fac) => {
                const Icon = fac.icon;
                const active = amenities.includes(fac.name);
                return (
                  <button
                    key={fac.name}
                    type="button"
                    className={`chip ${active ? "active" : ""}`}
                    onClick={() => toggleItem(setAmenities, fac.name)}
                  >
                    <Icon size={14} /> {fac.name}
                  </button>
                );
              })}
            </div>

            <div style={{ marginTop: 24 }}>
              <div className="field-label" style={{ marginBottom: 8 }}>Lifestyle tags</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {lifestyleTagOptions.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`chip ${lifestyleTags.includes(tag) ? "active" : ""}`}
                    onClick={() => toggleItem(setLifestyleTags, tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* STEP 4: PHOTOS */}
          <div className="form-section-card">
            <h2>Photography ({photoItems.length}/10)</h2>
            <p style={{ fontSize: "0.9rem", color: "var(--ink-secondary)" }}>
              Drag thumbnails to reorder. The first image becomes the cover across Dream Nest. JPEG, PNG, WebP, or AVIF up to 6 MB each.
            </p>

            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="listing-photos" direction="horizontal">
                {(provided) => (
                  <div className="photo-upload-grid" ref={provided.innerRef} {...provided.droppableProps}>
                    {photoItems.map((item, idx) => (
                      <Draggable key={item.id} draggableId={item.id} index={idx}>
                        {(dragProvided) => (
                          <div
                            className="photo-tile"
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                          >
                            <img src={item.preview} alt={`Upload preview ${idx + 1}`} />
                            {idx === 0 && <span className="photo-tile-cover">Cover</span>}
                            <button
                              type="button"
                              className="photo-tile-remove"
                              aria-label="Remove photo"
                              onClick={() => handleRemovePhoto(item.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}

                    {photoItems.length < 10 && (
                      <label htmlFor="listing-photo-input" className="upload-dropzone">
                        <ImagePlus size={26} color="var(--pine)" />
                        <span>Add Photos</span>
                        <input
                          id="listing-photo-input"
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          style={{ display: "none" }}
                          onChange={handleUploadPhotos}
                        />
                      </label>
                    )}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          </div>

          {/* STEP 5: COPY & PRICE */}
          <div className="form-section-card">
            <h2>Story, Pricing &amp; Nearby Context</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
              <div className="field">
                <label className="field-label" htmlFor="copy-title">Listing title *</label>
                <input
                  id="copy-title"
                  className="input"
                  placeholder="e.g. Sunlit Courtyard Loft"
                  value={copy.title}
                  onChange={(e) => setCopy((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="copy-desc">Full description *</label>
                <textarea
                  id="copy-desc"
                  className="textarea"
                  placeholder="Describe natural light, architecture, materials, and daily comfort…"
                  value={copy.description}
                  onChange={(e) => setCopy((p) => ({ ...p, description: e.target.value }))}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="copy-hl">Signature highlight *</label>
                <input
                  id="copy-hl"
                  className="input"
                  placeholder="One memorable line about what makes this place distinct"
                  value={copy.highlight}
                  onChange={(e) => setCopy((p) => ({ ...p, highlight: e.target.value }))}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="copy-hld">Highlight details *</label>
                <textarea
                  id="copy-hld"
                  className="textarea"
                  style={{ minHeight: 82 }}
                  value={copy.highlightDesc}
                  onChange={(e) => setCopy((p) => ({ ...p, highlightDesc: e.target.value }))}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="copy-nearby">Nearby highlights (one per line, optional)</label>
                <textarea
                  id="copy-nearby"
                  className="textarea"
                  style={{ minHeight: 86 }}
                  placeholder={"5 min walk to waterfront promenade\nLocal bakery and coffee roaster on the corner"}
                  value={nearbyText}
                  onChange={(e) => setNearbyText(e.target.value)}
                />
              </div>

              <div className="filter-row-2">
                <div className="field">
                  <label className="field-label" htmlFor="copy-price">Nightly price (USD) *</label>
                  <input
                    id="copy-price"
                    type="number"
                    min="1"
                    className="input tabular"
                    value={copy.price}
                    onChange={(e) => setCopy((p) => ({ ...p, price: e.target.value }))}
                    required
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="copy-area">Floor area (sq ft, optional)</label>
                  <input
                    id="copy-area"
                    type="number"
                    min="100"
                    className="input tabular"
                    placeholder="e.g. 1650"
                    value={copy.areaSqFt}
                    onChange={(e) => setCopy((p) => ({ ...p, areaSqFt: e.target.value }))}
                  />
                </div>
              </div>

              {isEdit && (
                <label className="amenity-check" style={{ marginTop: 6 }}>
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                  />
                  <span>Listing is active and accepting booking requests</span>
                </label>
              )}
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button type="button" className="btn btn-outline btn-lg" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? "Saving…" : isEdit ? "Save Changes" : "Publish Residence"}
            </button>
          </div>
        </form>
      </div>

      <Footer />
    </div>
  );
};

export default ListingFormPage;
