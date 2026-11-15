import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, Trash2, ArrowRight, AlertTriangle } from "lucide-react";
import { useCart } from "../context/CartContext";
import { ConfirmDialog, EmptyState, PageLoader, QuantityStepper } from "../components/ui";
import { foodImage, onImageError } from "../utils/images";
import { formatPrice, lineTotal } from "../utils/format";

export default function Cart() {
  const { items, loading, count, subtotal, update, remove, clear, isBusy } = useCart();
  const navigate = useNavigate();
  const [confirmClear, setConfirmClear] = useState(false);

  if (loading && !items.length) return <PageLoader label="Loading your cart..." />;

  if (!items.length) {
    return (
      <div className="container page">
        <EmptyState
          icon={<ShoppingBag size={34} />}
          title="Your cart is empty"
          text="Looks like you haven't added anything yet. Explore the menu and find something delicious."
          action={<Link to="/menu" className="btn btn-primary">Browse menu</Link>}
        />
      </div>
    );
  }

  const unavailable = items.filter((i) => !i.food?.available || i.food?.restaurant?.active === false);

  return (
    <div className="container page">
      <div className="page-title-row">
        <div><p className="kicker">Your order</p><h1>Cart <span className="muted-count">({count} item{count > 1 ? "s" : ""})</span></h1></div>
        <button className="btn btn-ghost text-danger" onClick={() => setConfirmClear(true)}><Trash2 size={16} /> Clear cart</button>
      </div>

      <div className="two-col">
        <section className="card cart-list">
          {unavailable.length > 0 && (
            <div className="alert alert-warning"><AlertTriangle size={17} /> Some items are no longer available. Remove them to continue to checkout.</div>
          )}
          {items.map((item) => {
            const food = item.food || {};
            const busy = isBusy(`item-${item.id}`);
            const itemUnavailable = !food.available || food.restaurant?.active === false;
            return (
              <div key={item.id} className={`cart-row ${busy ? "is-busy" : ""} ${itemUnavailable ? "is-unavailable" : ""}`}>
                <Link to={`/food/${food.id}`} className="cart-thumb"><img src={foodImage(food, 200)} alt={food.name} onError={onImageError(food, 200)} /></Link>
                <div className="cart-info">
                  <Link to={`/food/${food.id}`} className="cart-name">{food.name}</Link>
                  <small className="muted">{food.restaurant?.name}</small>
                  <span className="cart-unit">{formatPrice(item.price)} each</span>
                  {itemUnavailable && <span className="badge badge-order-failed">Unavailable</span>}
                </div>
                <QuantityStepper small value={item.quantity} min={1} disabled={busy} onChange={(q) => update(item, q)} />
                <strong className="cart-line">{formatPrice(lineTotal(item))}</strong>
                <button className="icon-btn text-danger" aria-label={`Remove ${food.name}`} disabled={busy} onClick={() => remove(item)}><Trash2 size={17} /></button>
              </div>
            );
          })}
        </section>

        <aside className="card summary-card sticky">
          <h3>Order summary</h3>
          <div className="summary-row"><span>Items ({count})</span><span>{formatPrice(subtotal)}</span></div>
          <div className="summary-row total"><span>Total</span><span>{formatPrice(subtotal)}</span></div>
          <p className="summary-note">Final amount is calculated by our server from current menu prices when you place the order.</p>
          <button className="btn btn-primary btn-lg btn-block" disabled={unavailable.length > 0} onClick={() => navigate("/checkout")}>
            Proceed to checkout <ArrowRight size={18} />
          </button>
          <Link to="/menu" className="btn btn-ghost btn-block">Add more items</Link>
        </aside>
      </div>

      {confirmClear && (
        <ConfirmDialog
          title="Clear your cart?"
          message="All items will be removed from your cart."
          confirmLabel="Clear cart"
          onClose={() => setConfirmClear(false)}
          onConfirm={async () => { await clear(); setConfirmClear(false); }}
        />
      )}
    </div>
  );
}
