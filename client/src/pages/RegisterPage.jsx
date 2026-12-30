import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Upload, X } from "lucide-react";
import BrandLogo from "../components/BrandLogo";
import { setLogin, showToast } from "../redux/state";
import { apiRequest } from "../utils/api";

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [profileImage, setProfileImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const passwordMismatch =
    formData.confirmPassword !== "" && formData.password !== formData.confirmPassword;

  useEffect(() => {
    if (!profileImage) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(profileImage);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [profileImage]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append("firstName", formData.firstName.trim());
      payload.append("lastName", formData.lastName.trim());
      payload.append("email", formData.email.trim());
      payload.append("password", formData.password);
      if (profileImage) {
        payload.append("profileImage", profileImage);
      }

      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: payload,
        isFormData: true,
      });

      if (data.token && data.user) {
        dispatch(setLogin({ user: data.user, token: data.token }));
        dispatch(showToast({ message: "Welcome to Dream Nest!", tone: "success" }));
        navigate("/dashboard");
      } else {
        dispatch(showToast({ message: "Account created. Please sign in.", tone: "success" }));
        navigate("/login");
      }
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <aside className="auth-visual">
        <img
          src="/assets/editorial/host-home.jpg"
          alt="Contemporary cedar-and-stucco residence surrounded by a quiet courtyard garden"
        />
        <div className="auth-visual-scrim" />
        <Link to="/" aria-label="Dream Nest Home">
          <BrandLogo light size={30} />
        </Link>
        <div>
          <h2 className="serif" style={{ fontSize: "2.3rem", lineHeight: 1.12, maxWidth: "17ch" }}>
            Discover, save, compare, and host thoughtfully designed spaces.
          </h2>
          <p style={{ marginTop: 14, color: "rgba(246,247,244,0.84)", maxWidth: "42ch", fontSize: "0.96rem" }}>
            One account lets you curate personal wishlists, send booking requests, and publish your own residence.
          </p>
        </div>
      </aside>

      <main className="auth-form-pane">
        <div className="auth-card">
          <div style={{ marginBottom: 24 }}>
            <Link to="/" style={{ display: "inline-block", marginBottom: 20 }}>
              <BrandLogo size={26} />
            </Link>
            <h1 className="serif" style={{ fontSize: "2.1rem" }}>Create account</h1>
            <p style={{ marginTop: 6, color: "var(--ink-secondary)", fontSize: "0.94rem" }}>
              Join Dream Nest in under a minute. Profile photos are optional.
            </p>
          </div>

          {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="filter-row-2">
              <div className="field">
                <label htmlFor="reg-first" className="field-label">First name</label>
                <input
                  id="reg-first"
                  name="firstName"
                  className="input"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="reg-last" className="field-label">Last name</label>
                <input
                  id="reg-last"
                  name="lastName"
                  className="input"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="reg-email" className="field-label">Email address</label>
              <input
                id="reg-email"
                name="email"
                type="email"
                className="input"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="filter-row-2">
              <div className="field">
                <label htmlFor="reg-pwd" className="field-label">Password</label>
                <input
                  id="reg-pwd"
                  name="password"
                  type="password"
                  className="input"
                  autoComplete="new-password"
                  minLength={6}
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="reg-cpwd" className="field-label">Confirm password</label>
                <input
                  id="reg-cpwd"
                  name="confirmPassword"
                  type="password"
                  className="input"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            {passwordMismatch && (
              <p style={{ fontSize: "0.82rem", color: "var(--danger)", fontWeight: 600 }}>
                Passwords do not match.
              </p>
            )}

            <div className="field">
              <span className="field-label">Profile photo (optional)</span>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <label
                  htmlFor="reg-avatar"
                  className="btn btn-outline btn-sm"
                  style={{ cursor: "pointer" }}
                >
                  <Upload size={15} /> {profileImage ? "Change Photo" : "Upload Photo"}
                </label>
                <input
                  id="reg-avatar"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  style={{ display: "none" }}
                  onChange={(e) => setProfileImage(e.target.files?.[0] || null)}
                />
                {previewUrl && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <img
                      src={previewUrl}
                      alt="Profile preview"
                      style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover" }}
                    />
                    <button
                      type="button"
                      aria-label="Remove selected photo"
                      onClick={() => setProfileImage(null)}
                      style={{ background: "none", border: "none", color: "var(--ink-muted)" }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting || passwordMismatch}
              style={{ marginTop: 8 }}
            >
              {submitting ? "Creating account…" : "Create Account"}
            </button>
          </form>

          <p style={{ marginTop: 22, fontSize: "0.9rem", color: "var(--ink-secondary)", textAlign: "center" }}>
            Already have an account?{" "}
            <Link to="/login" style={{ color: "var(--pine)", fontWeight: 700 }}>
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default RegisterPage;
