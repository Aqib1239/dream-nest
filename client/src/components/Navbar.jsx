import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Menu,
  X,
  LayoutDashboard,
  Heart,
  Calendar,
  Home,
  Inbox,
  LogOut,
  Plus,
  ChevronDown,
  Scale,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import { setLogout, showToast } from "../redux/state";
import { getAssetUrl, getInitials } from "../utils/api";

const Navbar = ({ overlay = false }) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef(null);

  const user = useSelector((state) => state.user);
  const compareIds = useSelector((state) => state.compareIds || []);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleLogout = () => {
    dispatch(setLogout());
    dispatch(showToast({ message: "Signed out of Dream Nest.", tone: "info" }));
    setMenuOpen(false);
    setMobileOpen(false);
    navigate("/");
  };

  const isLightBrand = overlay && !scrolled;

  return (
    <>
      <header className={`site-nav ${overlay ? "overlay" : ""} ${scrolled ? "scrolled" : ""}`}>
        <div className="site-nav-inner">
          <Link to="/" aria-label="Dream Nest Home">
            <BrandLogo light={isLightBrand} />
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            <NavLink to="/discover" className="nav-link">
              Discover
            </NavLink>
            <NavLink to="/collections" className="nav-link">
              Collections
            </NavLink>
            <NavLink to="/compare" className="nav-link">
              Compare
              {compareIds.length > 0 && <span className="nav-count">{compareIds.length}</span>}
            </NavLink>
            <NavLink to="/concierge" className="nav-link">
              <Sparkles size={15} />
              Concierge
            </NavLink>
          </nav>

          <div className="nav-actions">
            <Link to={user ? "/create-listing" : "/login"} className="nav-host-link">
              List a Space
            </Link>

            {user ? (
              <div className="nav-account-wrap" ref={menuRef}>
                <button
                  type="button"
                  className="nav-account-btn"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-label="Open account menu"
                >
                  {user.profileImagePath ? (
                    <img
                      src={getAssetUrl(user.profileImagePath)}
                      alt={`${user.firstName} ${user.lastName}`}
                      className="nav-avatar"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="nav-avatar">{getInitials(user.firstName, user.lastName)}</span>
                  )}
                  <ChevronDown size={15} />
                </button>

                {menuOpen && (
                  <div className="nav-dropdown" role="menu">
                    <div className="nav-dropdown-header">
                      <div className="nav-dropdown-name">
                        {user.firstName} {user.lastName}
                      </div>
                      <div className="nav-dropdown-email">{user.email}</div>
                    </div>

                    <Link className="nav-dropdown-item" to="/dashboard" onClick={() => setMenuOpen(false)}>
                      <LayoutDashboard size={16} /> Dashboard Overview
                    </Link>
                    <Link className="nav-dropdown-item" to="/dashboard?tab=saved" onClick={() => setMenuOpen(false)}>
                      <Heart size={16} /> Saved &amp; Collections
                    </Link>
                    <Link className="nav-dropdown-item" to="/dashboard?tab=trips" onClick={() => setMenuOpen(false)}>
                      <Calendar size={16} /> My Booking Requests
                    </Link>
                    <Link className="nav-dropdown-item" to="/dashboard?tab=properties" onClick={() => setMenuOpen(false)}>
                      <Home size={16} /> My Listings
                    </Link>
                    <Link className="nav-dropdown-item" to="/dashboard?tab=reservations" onClick={() => setMenuOpen(false)}>
                      <Inbox size={16} /> Host Requests
                    </Link>
                    <div className="nav-divider" />
                    <Link className="nav-dropdown-item" to="/create-listing" onClick={() => setMenuOpen(false)}>
                      <Plus size={16} /> Publish a Residence
                    </Link>
                    <Link className="nav-dropdown-item" to="/dashboard?tab=settings" onClick={() => setMenuOpen(false)}>
                      <UserIcon size={16} /> Profile &amp; Settings
                    </Link>
                    <div className="nav-divider" />
                    <button type="button" className="nav-dropdown-item danger" onClick={handleLogout}>
                      <LogOut size={16} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Link
                  to="/login"
                  className="btn btn-sm"
                  style={{
                    color: isLightBrand ? "#FFFFFF" : "var(--ink)",
                    background: "transparent",
                  }}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn btn-sm btn-primary"
                  style={isLightBrand ? { background: "#FFFFFF", color: "#15211C" } : undefined}
                >
                  Join
                </Link>
              </div>
            )}

            <button
              type="button"
              className="nav-mobile-toggle"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={24} />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setMobileOpen(false)}>
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-head">
              <BrandLogo />
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                style={{ background: "none", border: "none", padding: 4 }}
              >
                <X size={22} />
              </button>
            </div>

            <Link to="/discover" onClick={() => setMobileOpen(false)}>Discover Residences</Link>
            <Link to="/collections" onClick={() => setMobileOpen(false)}>Curated Collections</Link>
            <Link to="/compare" onClick={() => setMobileOpen(false)}>
              <Scale size={17} /> Compare ({compareIds.length})
            </Link>
            <Link to="/concierge" onClick={() => setMobileOpen(false)}>
              <Sparkles size={17} /> Property Concierge
            </Link>
            <Link to={user ? "/create-listing" : "/login"} onClick={() => setMobileOpen(false)}>
              <Plus size={17} /> List a Space
            </Link>

            <div className="nav-divider" />

            {user ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                  <LayoutDashboard size={17} /> Dashboard
                </Link>
                <Link to="/dashboard?tab=saved" onClick={() => setMobileOpen(false)}>
                  <Heart size={17} /> Saved &amp; Collections
                </Link>
                <Link to="/dashboard?tab=trips" onClick={() => setMobileOpen(false)}>
                  <Calendar size={17} /> Booking History
                </Link>
                <Link to="/dashboard?tab=properties" onClick={() => setMobileOpen(false)}>
                  <Home size={17} /> My Listings
                </Link>
                <Link to="/dashboard?tab=reservations" onClick={() => setMobileOpen(false)}>
                  <Inbox size={17} /> Host Requests
                </Link>
                <button type="button" className="drawer-item" style={{ color: "var(--danger)" }} onClick={handleLogout}>
                  <LogOut size={17} /> Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)}>Sign In</Link>
                <Link to="/register" className="btn btn-primary btn-block" style={{ marginTop: 8 }} onClick={() => setMobileOpen(false)}>
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
