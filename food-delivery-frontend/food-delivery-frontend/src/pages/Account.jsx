import { Link } from "react-router-dom";
import { MapPin, Package, ShoppingBag, LayoutDashboard, ChevronRight, Mail, Phone } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/format";
import { ThemeSegmented } from "../components/ThemeToggle";

export default function Account() {
  const { user, isAdmin } = useAuth();

  const links = [
    { to: "/orders", icon: Package, title: "My orders", text: "Track orders and complete pending payments" },
    { to: "/account/addresses", icon: MapPin, title: "Saved addresses", text: "Add, edit or remove delivery addresses" },
    { to: "/cart", icon: ShoppingBag, title: "Cart", text: "Review items in your cart" },
    ...(isAdmin ? [{ to: "/admin", icon: LayoutDashboard, title: "Admin dashboard", text: "Manage menu, restaurants and orders" }] : [])
  ];

  return (
    <div className="container page narrow">
      <div className="card profile-card">
        <span className="avatar avatar-lg">{initials(user?.name || user?.email)}</span>
        <div>
          <p className="kicker">{isAdmin ? "Administrator" : "Customer"}</p>
          <h1>{user?.name || "My account"}</h1>
          <div className="profile-meta">
            <span><Mail size={15} /> {user?.email}</span>
            {user?.phone && <span><Phone size={15} /> {user.phone}</span>}
          </div>
        </div>
      </div>

      <div className="card appearance-card">
        <div>
          <b>Appearance</b>
          <p className="muted">Choose light or dark mode, or follow your device setting.</p>
        </div>
        <ThemeSegmented />
      </div>

      <div className="account-links">
        {links.map(({ to, icon: Icon, title, text }) => (
          <Link key={to} to={to} className="card account-link">
            <span className="account-link-icon"><Icon size={20} /></span>
            <div><b>{title}</b><p className="muted">{text}</p></div>
            <ChevronRight size={18} />
          </Link>
        ))}
      </div>
    </div>
  );
}
