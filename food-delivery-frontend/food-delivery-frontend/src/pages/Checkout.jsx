import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { MapPin, Plus, Check, ShieldCheck, Pencil, Lock } from "lucide-react";
import { addressService, orderService } from "../services";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import AddressForm from "../components/AddressForm";
import { ErrorState, Modal, PageLoader, Spinner } from "../components/ui";
import { foodImage, onImageError } from "../utils/images";
import { formatAddress, formatPrice, lineTotal } from "../utils/format";

export default function Checkout() {
  const { items, count, subtotal, loading: cartLoading, refresh, reset } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null | "new" | address
  const [placing, setPlacing] = useState(false);
  const placingRef = useRef(false);

  const load = () => {
    setLoading(true);
    setError(null);
    addressService.mine()
      .then((list) => {
        setAddresses(list || []);
        setSelectedId((current) => current ?? list?.[0]?.id ?? null);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  async function saveAddress(payload) {
    try {
      if (editing === "new") {
        const created = await addressService.create(payload);
        setAddresses((list) => [...list, created]);
        setSelectedId(created.id);
        toast.success("Address added");
      } else {
        const updated = await addressService.update(editing.id, payload);
        setAddresses((list) => list.map((a) => (a.id === updated.id ? updated : a)));
        toast.success("Address updated");
      }
      setEditing(null);
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  }

  async function placeOrder() {
    if (placingRef.current) return; // guard against double clicks
    if (!selectedId) { toast.error("Please select a delivery address"); return; }
    placingRef.current = true;
    setPlacing(true);
    try {
      const order = await orderService.create(selectedId);
      reset(); // server cleared the cart
      navigate(`/payment/${order.id}`, { replace: true });
    } catch (err) {
      toast.error(err.message);
      refresh(); // menu prices/availability may have changed
      placingRef.current = false;
      setPlacing(false);
    }
  }

  if (loading || (cartLoading && !items.length)) return <PageLoader label="Preparing checkout..." />;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={load} /></div>;
  if (!items.length && !placing) return <Navigate to="/cart" replace />;

  const selected = addresses.find((a) => a.id === selectedId);

  return (
    <div className="container page">
      <div className="steps">
        <span className="step done"><Check size={14} /> Cart</span>
        <span className="step active">2 Address & review</span>
        <span className="step">3 Payment</span>
      </div>

      <div className="two-col">
        <div className="stack">
          <section className="card">
            <div className="card-head">
              <h2><MapPin size={20} /> Delivery address</h2>
              <button className="btn btn-outline btn-sm" onClick={() => setEditing("new")}><Plus size={15} /> Add new</button>
            </div>
            {addresses.length ? (
              <div className="address-options">
                {addresses.map((a) => (
                  <label key={a.id} className={`address-option ${a.id === selectedId ? "selected" : ""}`}>
                    <input type="radio" name="address" checked={a.id === selectedId} onChange={() => setSelectedId(a.id)} />
                    <span className="radio-dot" />
                    <div>
                      <b>{a.houseNumber}, {a.street}</b>
                      <p>{formatAddress({ ...a, houseNumber: null, street: null })}</p>
                    </div>
                    <button type="button" className="icon-btn" aria-label="Edit address" onClick={(e) => { e.preventDefault(); setEditing(a); }}><Pencil size={15} /></button>
                  </label>
                ))}
              </div>
            ) : (
              <div className="notice">You have no saved addresses yet. Add one to continue.</div>
            )}
          </section>

          <section className="card">
            <div className="card-head"><h2>Review items</h2><Link to="/cart" className="link-arrow">Edit cart</Link></div>
            <div className="review-items">
              {items.map((i) => (
                <div key={i.id} className="review-item">
                  <img src={foodImage(i.food, 120)} alt="" onError={onImageError(i.food, 120)} />
                  <div><b>{i.food?.name}</b><small className="muted">{i.quantity} × {formatPrice(i.price)}</small></div>
                  <span>{formatPrice(lineTotal(i))}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="card summary-card sticky">
          <h3>Order summary</h3>
          <div className="summary-row"><span>Items ({count})</span><span>{formatPrice(subtotal)}</span></div>
          <div className="summary-row total"><span>Total payable</span><span>{formatPrice(subtotal)}</span></div>
          {selected && <div className="summary-address"><MapPin size={16} /><span>{formatAddress(selected)}</span></div>}
          <button className="btn btn-primary btn-lg btn-block" disabled={!selectedId || placing} onClick={placeOrder}>
            {placing ? <><Spinner size={18} light /> Placing order...</> : <><Lock size={17} /> Place order & pay</>}
          </button>
          <p className="summary-note"><ShieldCheck size={14} /> Your order is confirmed only after payment is verified.</p>
        </aside>
      </div>

      {editing && (
        <Modal title={editing === "new" ? "Add delivery address" : "Edit address"} onClose={() => setEditing(null)}>
          <AddressForm initial={editing === "new" ? null : editing} onSubmit={saveAddress} onCancel={() => setEditing(null)} />
        </Modal>
      )}
    </div>
  );
}
