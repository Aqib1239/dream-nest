export const PropertyCardSkeleton = () => (
  <div className="property-card" aria-hidden="true">
    <div className="skeleton" style={{ aspectRatio: "4 / 3", borderRadius: 0 }} />
    <div className="card-body">
      <div className="skeleton" style={{ height: 14, width: "45%" }} />
      <div className="skeleton" style={{ height: 22, width: "80%" }} />
      <div className="skeleton" style={{ height: 14, width: "100%" }} />
      <div className="skeleton" style={{ height: 14, width: "65%" }} />
      <div className="card-footer">
        <div className="skeleton" style={{ height: 20, width: 90 }} />
        <div className="skeleton" style={{ height: 14, width: 80 }} />
      </div>
    </div>
  </div>
);

export const PropertyGridSkeleton = ({ count = 6 }) => (
  <div className="property-grid">
    {Array.from({ length: count }).map((_, i) => (
      <PropertyCardSkeleton key={i} />
    ))}
  </div>
);
