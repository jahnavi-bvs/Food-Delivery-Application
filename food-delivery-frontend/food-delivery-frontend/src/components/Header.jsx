import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ShoppingBag, Search, User, LogOut, Package, MapPin, LayoutDashboard, Menu as MenuIcon, X, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { initials } from "../utils/format";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => { setMenuOpen(false); setMobileOpen(false); }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const onClick = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    window.addEventListener("scroll", onScroll);
    document.addEventListener("mousedown", onClick);
    return () => { window.removeEventListener("scroll", onScroll); document.removeEventListener("mousedown", onClick); };
  }, []);

  function submitSearch(e) {
    e.preventDefault();
    navigate(`/menu${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`);
  }

  function handleLogout() {
    logout();
    toast.success("You've been signed out");
    navigate("/");
  }

  return (
    <header className={`site-header ${scrolled ? "scrolled" : ""}`}>
      <div className="container header-inner">
        <button className="icon-btn mobile-only" aria-label="Open menu" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X size={22} /> : <MenuIcon size={22} />}
        </button>

        <Link to="/" className="brand" aria-label="Foodify home"><Logo /></Link>

        <form className="header-search" onSubmit={submitSearch} role="search">
          <Search size={18} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search biryani, pizza, desserts..." aria-label="Search food" />
        </form>

        <nav className={`main-nav ${mobileOpen ? "open" : ""}`}>
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/menu">Menu</NavLink>
          {isAuthenticated && <NavLink to="/orders">Orders</NavLink>}
          {isAdmin && <NavLink to="/admin" className="nav-admin"><LayoutDashboard size={16} /> Admin</NavLink>}
        </nav>

        <div className="header-actions">
          <ThemeToggle />
          <Link to="/cart" className="cart-link" aria-label={`Cart with ${count} items`}>
            <ShoppingBag size={21} />
            <span className="desktop-only">Cart</span>
            {count > 0 && <b className="cart-count">{count > 99 ? "99+" : count}</b>}
          </Link>

          {isAuthenticated ? (
            <div className="account" ref={menuRef}>
              <button className="account-btn" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
                <span className="avatar">{initials(user.name || user.email)}</span>
                <span className="desktop-only account-name">{user.name?.split(" ")[0] || "Account"}</span>
                <ChevronDown size={15} className="desktop-only" />
              </button>
              {menuOpen && (
                <div className="dropdown">
                  <div className="dropdown-head">
                    <b>{user.name || "Welcome"}</b>
                    <small>{user.email}</small>
                  </div>
                  <Link to="/account"><User size={16} /> My account</Link>
                  <Link to="/account/addresses"><MapPin size={16} /> Saved addresses</Link>
                  <Link to="/orders"><Package size={16} /> My orders</Link>
                  {isAdmin && <Link to="/admin"><LayoutDashboard size={16} /> Admin dashboard</Link>}
                  <button onClick={handleLogout} className="danger"><LogOut size={16} /> Sign out</button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-links">
              <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
              <Link to="/register" className="btn btn-primary btn-sm desktop-only">Sign up</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
