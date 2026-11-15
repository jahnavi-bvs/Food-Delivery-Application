const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

export const formatPrice = (value) => inr.format(Number(value || 0)).replace(/\.00$/, "");

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "—";

export const formatShortDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const formatAddress = (a) =>
  a ? [a.houseNumber, a.street, a.landmark ? `Near ${a.landmark}` : null, a.city, `${a.state} ${a.pincode}`].filter(Boolean).join(", ") : "";

export const initials = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "U";

export const itemCount = (items = []) => items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);

export const lineTotal = (item) => Number(item.price ?? item.food?.price ?? 0) * Number(item.quantity || 0);

export const cartSubtotal = (items = []) => items.reduce((sum, i) => sum + lineTotal(i), 0);
