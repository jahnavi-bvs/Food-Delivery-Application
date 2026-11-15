import { useMemo, useState } from "react";
import { Search, Eye } from "lucide-react";
import { adminService, paymentService } from "../../services";
import { useAsync } from "../../hooks/useAsync";
import { useToast } from "../../context/ToastContext";
import { EmptyState, ErrorState, Modal, PageLoader, Spinner, StatusBadge } from "../../components/ui";
import { formatAddress, formatDate, formatPrice } from "../../utils/format";

export default function AdminOrders() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync(() => adminService.orders(), []);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState(null);
  const [payment, setPayment] = useState(null);
  const [updating, setUpdating] = useState(null);

  const orders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data || []).filter((o) =>
      (filter === "ALL" || o.status === filter) &&
      (!q || String(o.id).includes(q) || o.user?.email?.toLowerCase().includes(q) || o.user?.name?.toLowerCase().includes(q)));
  }, [data, filter, search]);

  async function open(order) {
    setViewing(order);
    setPayment(null);
    if (!order.paymentStatus || order.paymentStatus === "PENDING") { setPayment(false); return; }
    paymentService.byOrder(order.id).then(setPayment).catch(() => setPayment(false));
  }

  // Backend only allows CONFIRMED once a verified payment exists
  async function confirm(order) {
    setUpdating(order.id);
    try {
      const updated = await adminService.updateStatus(order.id, "CONFIRMED");
      setData((data || []).map((o) => (o.id === updated.id ? updated : o)));
      if (viewing?.id === updated.id) setViewing(updated);
      toast.success(`Order #${order.id} confirmed`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdating(null);
    }
  }

  if (loading) return <PageLoader label="Loading orders..." />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const count = (s) => (data || []).filter((o) => s === "ALL" || o.status === s).length;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div><h1>Orders</h1><p className="muted">Status flow: PLACED → CONFIRMED (after verified payment)</p></div>
        <button className="btn btn-outline btn-sm" onClick={reload}>Refresh</button>
      </div>

      <div className="admin-toolbar">
        <div className="chip-row">
          {["ALL", "PLACED", "CONFIRMED"].map((s) => (
            <button key={s} className={`chip ${filter === s ? "active" : ""}`} onClick={() => setFilter(s)}>
              {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()} <span className="chip-count">{count(s)}</span>
            </button>
          ))}
        </div>
        <div className="toolbar-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order # or customer" /></div>
      </div>

      <div className="card table-card">
        {orders.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Date</th><th>Amount</th><th>Payment</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><b>#{o.id}</b></td>
                    <td><div className="cell-stack"><b>{o.user?.name}</b><small className="muted">{o.user?.email}</small></div></td>
                    <td>{o.items?.reduce((s, i) => s + i.quantity, 0) || 0}</td>
                    <td className="muted nowrap">{formatDate(o.orderDate)}</td>
                    <td className="nowrap">{formatPrice(o.totalAmount)}</td>
                    <td><StatusBadge status={o.paymentStatus} kind="payment" /></td>
                    <td><StatusBadge status={o.status} /></td>
                    <td className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => open(o)}><Eye size={15} /> View</button>
                      {o.status === "PLACED" && o.paymentStatus === "SUCCESS" && (
                        <button className="btn btn-primary btn-sm" disabled={updating === o.id} onClick={() => confirm(o)}>{updating === o.id ? <Spinner size={14} light /> : "Confirm"}</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No orders found" text="Try a different filter or search." />}
      </div>

      {viewing && (
        <Modal title={`Order #${viewing.id}`} onClose={() => setViewing(null)} wide>
          <div className="order-modal">
            <div className="order-modal-row">
              <div><small className="muted">Customer</small><b>{viewing.user?.name}</b><span>{viewing.user?.email}</span>{viewing.user?.phone && <span>{viewing.user.phone}</span>}</div>
              <div><small className="muted">Delivery address</small><span>{formatAddress(viewing.address)}</span></div>
              <div><small className="muted">Placed</small><span>{formatDate(viewing.orderDate)}</span><StatusBadge status={viewing.status} /></div>
            </div>
            <table className="table compact">
              <thead><tr><th>Item</th><th>Restaurant</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
              <tbody>
                {viewing.items?.map((i) => (
                  <tr key={i.id}><td>{i.food?.name}</td><td className="muted">{i.food?.restaurant?.name}</td><td>{i.quantity}</td><td>{formatPrice(i.price)}</td><td>{formatPrice(i.price * i.quantity)}</td></tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={4}><b>Total</b></td><td><b>{formatPrice(viewing.totalAmount)}</b></td></tr></tfoot>
            </table>
            <div className="payment-box">
              <h4>Payment</h4>
              {payment === null ? <Spinner size={18} /> : payment === false ? <p className="muted">No payment has been started for this order.</p> : (
                <div className="kv-grid">
                  <span>Status</span><StatusBadge status={payment.paymentStatus} kind="payment" />
                  <span>Method</span><span>{payment.paymentMethod || "—"}</span>
                  <span>Gateway order</span><span className="mono">{payment.razorpayOrderId || "—"}</span>
                  <span>Gateway payment</span><span className="mono">{payment.razorpayPaymentId || "—"}</span>
                  <span>Paid on</span><span>{formatDate(payment.paymentDate)}</span>
                  {payment.failureReason && <><span>Failure reason</span><span>{payment.failureReason}</span></>}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
