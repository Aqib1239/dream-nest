import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { clearToast } from "../redux/state";

const ToastHost = () => {
  const toast = useSelector((state) => state.toast);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => dispatch(clearToast()), 3600);
    return () => clearTimeout(timer);
  }, [toast, dispatch]);

  if (!toast || !toast.message) return null;

  const Icon =
    toast.tone === "success" ? CheckCircle2 : toast.tone === "error" ? AlertCircle : Info;

  return (
    <div className={`toast-bar ${toast.tone}`} role="status" aria-live="polite">
      <Icon size={18} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1 }}>{toast.message}</span>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => dispatch(clearToast())}
        style={{ background: "none", border: "none", color: "inherit", display: "grid", placeItems: "center" }}
      >
        <X size={16} />
      </button>
    </div>
  );
};

export default ToastHost;
