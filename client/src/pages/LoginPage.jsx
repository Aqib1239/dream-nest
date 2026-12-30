import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Eye, EyeOff } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { setLogin, showToast } from "../redux/state";
import { apiRequest } from "../utils/api";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || "/";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      dispatch(setLogin({ user: data.user, token: data.token }));
      dispatch(showToast({ message: `Welcome back, ${data.user.firstName}.`, tone: "success" }));
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <aside className="auth-visual">
        <img
          src="/assets/editorial/auth-living.jpg"
          alt="Twilight penthouse living room overlooking the city skyline"
        />
        <div className="auth-visual-scrim" />
        <Link to="/" aria-label="Dream Nest Home">
          <BrandLogo light size={30} />
        </Link>
        <div>
          <h2 className="serif" style={{ fontSize: "2.35rem", lineHeight: 1.12, maxWidth: "16ch" }}>
            Return to the homes you saved and the trips ahead.
          </h2>
          <p style={{ marginTop: 14, color: "rgba(246,247,244,0.84)", maxWidth: "42ch", fontSize: "0.96rem" }}>
            Manage your personal collections, review booking requests, and communicate directly with hosts.
          </p>
        </div>
      </aside>

      <main className="auth-form-pane">
        <div className="auth-card">
          <div style={{ marginBottom: 28 }}>
            <Link to="/" style={{ display: "inline-block", marginBottom: 22 }}>
              <BrandLogo size={26} />
            </Link>
            <h1 className="serif" style={{ fontSize: "2.1rem" }}>Sign in</h1>
            <p style={{ marginTop: 6, color: "var(--ink-secondary)", fontSize: "0.94rem" }}>
              Enter your account credentials to continue to Dream Nest.
            </p>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 18 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="field">
              <label htmlFor="login-email" className="field-label">Email address</label>
              <input
                id="login-email"
                type="email"
                className="input"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password" className="field-label">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  id="login-password"
                  type={showPwd ? "text" : "password"}
                  className="input"
                  style={{ paddingRight: 42 }}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label={showPwd ? "Hide password" : "Show password"}
                  onClick={() => setShowPwd((p) => !p)}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    color: "var(--ink-muted)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting} style={{ marginTop: 6 }}>
              {submitting ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <p style={{ marginTop: 22, fontSize: "0.9rem", color: "var(--ink-secondary)", textAlign: "center" }}>
            New to Dream Nest?{" "}
            <Link to="/register" style={{ color: "var(--pine)", fontWeight: 700 }}>
              Create an account
            </Link>
          </p>

          <div
            style={{
              marginTop: 26,
              padding: 14,
              borderRadius: "var(--radius-sm)",
              background: "var(--bg-muted)",
              border: "1px solid var(--border)",
              fontSize: "0.8rem",
              color: "var(--ink-secondary)",
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 4, color: "var(--ink)" }}>
              Demo accounts (seeded locally)
            </div>
            <div>Guest: <code>clara.guest@dreamnest.dev</code> / <code>DreamGuest2026!</code></div>
            <div>Host: <code>maya.host@dreamnest.dev</code> / <code>DreamHost2026!</code></div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
