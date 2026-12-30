import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import HomePage from "./pages/HomePage";
import DiscoverPage from "./pages/DiscoverPage";
import ListingDetails from "./pages/ListingDetails";
import CollectionsPage from "./pages/CollectionsPage";
import ComparePage from "./pages/ComparePage";
import ConciergePage from "./pages/ConciergePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ListingFormPage from "./pages/ListingFormPage";
import DashboardPage from "./pages/DashboardPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProtectedRoute from "./components/ProtectedRoute";
import ToastHost from "./components/ToastHost";
import { apiRequest } from "./utils/api";
import { setLogout, setUser, showToast } from "./redux/state";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function SessionValidator() {
  const token = useSelector((state) => state.token);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiRequest("/auth/me", { token })
      .then((data) => {
        if (active && data?.user) {
          dispatch(setUser(data.user));
        }
      })
      .catch((err) => {
        if (active && err.status === 401) {
          dispatch(setLogout());
          dispatch(
            showToast({
              message: "Your session expired. Please sign in again.",
              tone: "info",
            })
          );
        }
      });
    return () => {
      active = false;
    };
  }, [token, dispatch]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <SessionValidator />
      <ToastHost />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/properties/category/:category" element={<DiscoverPage />} />
        <Route path="/properties/search/:search" element={<DiscoverPage />} />
        <Route path="/properties/:listingId" element={<ListingDetails />} />
        <Route path="/collections" element={<CollectionsPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/concierge" element={<ConciergePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/create-listing"
          element={
            <ProtectedRoute>
              <ListingFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/edit-listing/:listingId"
          element={
            <ProtectedRoute>
              <ListingFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Legacy URL aliases preserved */}
        <Route
          path="/:userId/trips"
          element={
            <ProtectedRoute>
              <DashboardPage defaultTab="trips" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/:userId/wishList"
          element={
            <ProtectedRoute>
              <DashboardPage defaultTab="saved" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/:userId/properties"
          element={
            <ProtectedRoute>
              <DashboardPage defaultTab="properties" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/:userId/reservations"
          element={
            <ProtectedRoute>
              <DashboardPage defaultTab="reservations" />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
