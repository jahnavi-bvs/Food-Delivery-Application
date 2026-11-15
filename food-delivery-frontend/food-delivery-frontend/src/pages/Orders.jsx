import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Package, ChevronRight, MapPin, CreditCard } from "lucide-react";
import { orderService } from "../services";
import { useAsync } from "../hooks/useAsync";
import { EmptyState, ErrorState, PageLoader, StatusBadge } from "../components/ui";
import { foodImage, onImageError } from "../utils/images";
import { formatDate, formatPrice } from "../utils/format";

const TABS = [
  { key: "ALL", label: "All" },
  { key: "PLACED", label: "Awaiting payment" },
  { key: "CONFIRMED", label: "Confirmed" }
];

export default function Orders() {
  const { data, loading, error, reload } = useAsync(() => orderService.mine(), []);
  const [tab, setTab] = useState("ALL");

  const orders = useMemo(() => (data || []).filter((o) => tab === "ALL" || o.status === tab), [data, tab]);

  if (loading) return <PageLoader label="Loading your orders..." />;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;

  return (
    <div className="container page">
      <div className="page-title-row"><div><p className="kicker">History</p><h1>My orders</h1></div></div>

      {!data?.length ? (
        <EmptyState icon={<Package size={34} />} title="No orders yet" text="When you place an order, it will show up here." action={<Link to="/menu" className="btn btn-primary">Start ordering</Link>} />
      ) : (
        <>
          <div className="chip-row">
            {TABS.map((t) => (
              <button key={t.key} className={`chip ${tab === t.key ? "active" : ""}`} onClick={() => setTab(t.key)}>
                {t.label} <span className="chip-count">{t.key === "ALL" ? data.length : data.filter((o) => o.status === t.key).length}</span>
              </button>
            ))}
          </div>

          <div className="order-list">
            {orders.map((o) => (
              <article key={o.id} className="card order-card">
                <Link to={`/orders/${o.id}`} className="order-card-main">
                  <div className="order-thumbs">
                    {o.items?.slice(0, 3).map((i) => <img key={i.id} src={foodImage(i.food, 120)} alt="" onError={onImageError(i.food, 120)} />)}
                  </div>
                  <div className="order-card-info">
                    <div className="order-card-top">
                      <h3>Order #{o.id}</h3>
                      <StatusBadge status={o.status} />
                    </div>
                    <p className="muted">{o.items?.map((i) => `${i.quantity} × ${i.food?.name}`).join(", ")}</p>
                    <div className="order-card-meta">
                      <span>{formatDate(o.orderDate)}</span>
                      {o.address && <span><MapPin size={13} /> {o.address.city}</span>}
                      <span><CreditCard size={13} /> <StatusBadge status={o.paymentStatus} kind="payment" /></span>
                    </div>
                  </div>
                  <div className="order-card-amount">
                    <strong>{formatPrice(o.totalAmount)}</strong>
                    <ChevronRight size={18} />
                  </div>
                </Link>
                {o.status === "PLACED" && (
                  <div className="order-card-actions">
                    <span className="muted small">Payment pending — your order will be confirmed once paid.</span>
                    <Link to={`/payment/${o.id}`} className="btn btn-primary btn-sm">Complete payment</Link>
                  </div>
                )}
              </article>
            ))}
            {!orders.length && <p className="muted center">No orders in this tab.</p>}
          </div>
        </>
      )}
    </div>
  );
}
