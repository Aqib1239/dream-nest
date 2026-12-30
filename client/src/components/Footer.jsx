import { Link } from "react-router-dom";
import { Mail, MapPin } from "lucide-react";
import BrandLogo from "./BrandLogo";

const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/">
              <BrandLogo light size={30} />
            </Link>
            <p
              style={{
                marginTop: 16,
                fontSize: "0.9rem",
                color: "var(--ink-inverse-muted)",
                maxWidth: "34ch",
                lineHeight: 1.65,
              }}
            >
              A curated property discovery platform for architecture-led homes, sunlit
              apartments, and distinctive stays built around how you live and work.
            </p>
          </div>

          <div>
            <h3 className="footer-heading">Explore</h3>
            <ul className="footer-links">
              <li><Link to="/discover">All Residences</Link></li>
              <li><Link to="/collections">Curated Collections</Link></li>
              <li><Link to="/compare">Compare Properties</Link></li>
              <li><Link to="/concierge">Smart Concierge</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">Hosting</h3>
            <ul className="footer-links">
              <li><Link to="/create-listing">Publish a Property</Link></li>
              <li><Link to="/dashboard?tab=properties">Manage Listings</Link></li>
              <li><Link to="/dashboard?tab=reservations">Booking Requests</Link></li>
              <li><Link to="/dashboard?tab=inquiries">Guest Inquiries</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">Dream Nest</h3>
            <ul className="footer-links">
              <li style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Mail size={15} />
                <span>concierge@dreamnest.dev</span>
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <MapPin size={15} />
                <span>Global curated residences</span>
              </li>
              <li><Link to="/discover?category=Luxury">Luxury Architecture</Link></li>
              <li><Link to="/discover?collection=remote-work">Remote-Work Sanctuaries</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Dream Nest. Architectural Stays &amp; Living.</span>
          <span>Live MongoDB Discovery · Direct Host Requests</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
