import { useEffect } from "react";
import "./Toast.scss";

export default function Toast({
  message,
  type = "info",
  onClose,
  duration = 4000,
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const icons = {
    success: "✓",
    error: "✕",
    warning: "⚠",
    info: "ℹ",
  };

  return (
    <div className={`toast toast--${type}`} onClick={onClose}>
      <div className="toast__icon">{icons[type]}</div>
      <p className="toast__message">{message}</p>
    </div>
  );
}
