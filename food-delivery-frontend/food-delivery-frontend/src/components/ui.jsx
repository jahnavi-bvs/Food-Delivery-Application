// Small reusable UI building blocks
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Minus, Plus, RefreshCw, Star, X } from "lucide-react";

export function Spinner({ size = 20, light = false }) {
  return <span className={`spinner ${light ? "spinner-light" : ""}`} style={{ width: size, height: size }} aria-label="Loading" />;
}

export function PageLoader({ label = "Loading..." }) {
  return (
    <div className="page-loader">
      <Spinner size={34} />
      <p>{label}</p>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="empty-state error-state">
      <div className="empty-icon"><AlertTriangle size={30} /></div>
      <h3>We couldn't load this</h3>
      <p>{error?.message || "Something went wrong."}</p>
      {onRetry && <button className="btn btn-outline" onClick={onRetry}><RefreshCw size={16} /> Try again</button>}
    </div>
  );
}

const STATUS_LABELS = {
  PLACED: "Placed",
  CONFIRMED: "Confirmed",
  SUCCESS: "Paid",
  CREATED: "Awaiting payment",
  PENDING: "Payment pending",
  FAILED: "Payment failed"
};

export function StatusBadge({ status, kind = "order" }) {
  const key = (status || "PENDING").toUpperCase();
  return <span className={`badge badge-${kind}-${key.toLowerCase()}`}>{STATUS_LABELS[key] || key}</span>;
}

// Indian food-labelling style veg / non-veg marker
export function VegMark({ veg, size = 16 }) {
  if (veg === null || veg === undefined) return null;
  return (
    <span className={`veg-mark ${veg ? "is-veg" : "is-nonveg"}`} style={{ width: size, height: size }} title={veg ? "Vegetarian" : "Non-vegetarian"} aria-label={veg ? "Vegetarian" : "Non-vegetarian"}>
      <span />
    </span>
  );
}

export function Stars({ value = 0, size = 14 }) {
  return (
    <span className="stars" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? "on" : ""} fill="currentColor" />
      ))}
    </span>
  );
}

export function RatingPill({ summary }) {
  if (!summary?.reviewCount) return <span className="rating-pill new">New</span>;
  return (
    <span className="rating-pill">
      <Star size={12} fill="currentColor" /> {Number(summary.averageRating).toFixed(1)}
      <small>({summary.reviewCount})</small>
    </span>
  );
}

export function QuantityStepper({ value, onChange, min = 1, max = 50, disabled, small }) {
  return (
    <div className={`stepper ${small ? "stepper-sm" : ""}`}>
      <button type="button" aria-label="Decrease" disabled={disabled || value <= min - 1} onClick={() => onChange(value - 1)}><Minus size={15} /></button>
      <span>{value}</span>
      <button type="button" aria-label="Increase" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}><Plus size={15} /></button>
    </div>
  );
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.classList.add("no-scroll");
    return () => { document.removeEventListener("keydown", onKey); document.body.classList.remove("no-scroll"); };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" aria-label="Close" onClick={onClose}><X size={19} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = "Delete", danger = true, busy, onConfirm, onClose }) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
        <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm} disabled={busy}>
          {busy ? <Spinner size={16} light /> : confirmLabel}
        </button>
      </>}
    >
      <p className="muted">{message}</p>
    </Modal>
  );
}

export function SectionHeader({ kicker, title, action, as: Tag = "h2" }) {
  return (
    <div className="section-header">
      <div>
        {kicker && <p className="kicker">{kicker}</p>}
        <Tag>{title}</Tag>
      </div>
      {action}
    </div>
  );
}

export function BackLink({ to, children }) {
  return <Link to={to} className="back-link">← {children}</Link>;
}
