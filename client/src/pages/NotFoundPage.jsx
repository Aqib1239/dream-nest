import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const NotFoundPage = () => (
  <div>
    <Navbar />
    <div className="container" style={{ paddingBlock: 110 }}>
      <div className="empty-state" style={{ maxWidth: 580, margin: "0 auto" }}>
        <span className="badge badge-pine">404</span>
        <h1 className="serif" style={{ fontSize: "2.2rem" }}>Page not found</h1>
        <p>The page or residence you were looking for has moved or no longer exists.</p>
        <div style={{ display: "flex", gap: 10 }}>
          <Link to="/" className="btn btn-primary">Back Home</Link>
          <Link to="/discover" className="btn btn-outline">Discover Homes</Link>
        </div>
      </div>
    </div>
    <Footer />
  </div>
);

export default NotFoundPage;
