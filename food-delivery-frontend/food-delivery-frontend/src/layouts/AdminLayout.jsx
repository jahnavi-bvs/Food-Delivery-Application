import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, UtensilsCrossed, Tags, Store, ReceiptText, LogOut, ArrowLeft, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import { initials } from "../utils/format";

const LINKS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: ReceiptText },
  { to: "/admin/foods", label: "Foods", icon: UtensilsCrossed },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/restaurants", label: "Restaurants", icon: Store }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${open ? "open" : ""}`}>
        <Link to="/admin" className="admin-brand"><Logo onDark /><span className="admin-tag">Admin</span></Link>
        <nav>
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}><Icon size={18} /> {label}</NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-foot">
          <Link to="/"><ArrowLeft size={16} /> Back to store</Link>
          <button onClick={() => { logout(); toast.success("Signed out"); navigate("/"); }}><LogOut size={16} /> Sign out</button>
        </div>
      </aside>
      {open && <div className="admin-overlay" onClick={() => setOpen(false)} />}
      <div className="admin-main">
        <header className="admin-topbar">
          <button className="icon-btn admin-menu-btn" aria-label="Toggle menu" onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="admin-topbar-right">
            <ThemeToggle />
            <div className="admin-user">
              <span className="avatar">{initials(user?.name || user?.email)}</span>
              <div><b>{user?.name || "Administrator"}</b><small>{user?.email}</small></div>
            </div>
          </div>
        </header>
        <div className="admin-content"><Outlet /></div>
      </div>
    </div>
  );
}
