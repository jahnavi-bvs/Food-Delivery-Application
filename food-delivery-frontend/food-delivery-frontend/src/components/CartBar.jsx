import { Link, useLocation } from "react-router-dom";
import { ShoppingBag, ChevronRight } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../utils/format";

const HIDDEN_ON = ["/cart", "/checkout", "/payment", "/login", "/register"];

// Floating "View cart" bar shown while browsing once the cart has items
export default function CartBar() {
  const { count, subtotal } = useCart();
  const { pathname } = useLocation();
  if (!count || HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;

  return (
    <div className="cart-bar-wrap">
      <Link to="/cart" className="cart-bar">
        <span className="cart-bar-left">
          <ShoppingBag size={18} />
          <span><b>{count} item{count > 1 ? "s" : ""}</b> · {formatPrice(subtotal)}</span>
        </span>
        <span className="cart-bar-right">View cart <ChevronRight size={18} /></span>
      </Link>
    </div>
  );
}
