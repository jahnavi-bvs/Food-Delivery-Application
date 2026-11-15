import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Clock, MapPin, CreditCard, Star } from "lucide-react";
import { orderService, paymentService, reviewService } from "../services";
import { useAsync } from "../hooks/useAsync";
import RatingForm from "../components/RatingForm";
import { BackLink, EmptyState, ErrorState, Modal, PageLoader, StatusBadge } from "../components/ui";
import { foodImage, onImageError } from "../utils/images";
import { formatAddress, formatDate, formatPrice } from "../utils/format";

export default function OrderDetails() {
  const { id } = useParams();
  const [rating, setRating] = useState(null); // food being rated in the modal
  const { data, loading, error, reload, setData } = useAsync(async () => {
    const order = await orderService.byId(id);
    // No payment record exists until checkout has been started
    const payment = order.paymentStatus && order.paymentStatus !== "PENDING"
      ? await paymentService.byOrder(id).catch(() => null)
      : null;
    const myReviews = order.status === "CONFIRMED" ? await reviewService.mine().catch(() => []) : [];
    return { order, payment, myReviews };
  }, [id]);

  if (loading) return <PageLoader label="Loading order..." />;
  if (error) {
    return (
      <div className="container page">
        {error.status === 403 || error.status === 404
          ? <EmptyState title="Order not found" text="This order doesn't exist or doesn't belong to your account." action={<Link to="/orders" className="btn btn-primary">My orders</Link>} />
          : <ErrorState error={error} onRetry={reload} />}
      </div>
    );
  }

  const { order, payment } = data;
  const confirmed = order.status === "CONFIRMED";
  const myRatings = Object.fromEntries((data.myReviews || []).map((r) => [r.food?.id, r.rating]));

  const ratingModal = rating && (
    <Modal title={`Rate ${rating.name}`} onClose={() => setRating(null)}>
      <RatingForm
        compact
        foodId={rating.id}
        foodName={rating.name}
        onSubmitted={(review) => { setData({ ...data, myReviews: [review, ...(data.myReviews || [])] }); setRating(null); }}
      />
    </Modal>
  );

  return (
    <div className="container page">
      <BackLink to="/orders">All orders</BackLink>

      <div className="page-title-row">
        <div><p className="kicker">Placed {formatDate(order.orderDate)}</p><h1>Order #{order.id}</h1></div>
        <StatusBadge status={order.status} />
      </div>

      <div className="two-col">
        <div className="stack">
          <section className="card">
            <h2 className="card-title">Order status</h2>
            <ol className="timeline">
              <li className="done">
                <span className="timeline-dot"><Check size={15} /></span>
                <div><b>Order placed</b><p>{formatDate(order.orderDate)}</p></div>
              </li>
              <li className={confirmed ? "done" : "pending"}>
                <span className="timeline-dot">{confirmed ? <Check size={15} /> : <Clock size={15} />}</span>
                <div>
                  <b>Order confirmed</b>
                  <p>{confirmed ? `Payment verified${payment?.paymentDate ? ` on ${formatDate(payment.paymentDate)}` : ""}.` : "Waiting for payment. Your order will be confirmed once payment is verified."}</p>
                </div>
              </li>
            </ol>
            {!confirmed && <Link to={`/payment/${order.id}`} className="btn btn-primary">Complete payment · {formatPrice(order.totalAmount)}</Link>}
          </section>

          <section className="card">
            <h2 className="card-title">Items</h2>
            <div className="review-items">
              {order.items?.map((i) => (
                <div key={i.id} className="review-item">
                  <img src={foodImage(i.food, 120)} alt="" onError={onImageError(i.food, 120)} />
                  <div>
                    <Link to={`/food/${i.food?.id}`}><b>{i.food?.name}</b></Link>
                    <small className="muted">{i.food?.restaurant?.name} · {i.quantity} × {formatPrice(i.price)}</small>
                  </div>
                  <div className="review-item-end">
                    <span>{formatPrice(i.price * i.quantity)}</span>
                    {confirmed && (myRatings[i.food?.id]
                      ? <span className="rated-chip"><Star size={12} fill="currentColor" /> You rated {myRatings[i.food.id]}</span>
                      : <button className="btn btn-outline btn-sm rate-btn" onClick={() => setRating(i.food)}><Star size={14} /> Rate</button>)}
                  </div>
                </div>
              ))}
            </div>
            <div className="summary-row total"><span>Total</span><span>{formatPrice(order.totalAmount)}</span></div>
          </section>
        </div>

        <aside className="stack">
          <section className="card">
            <h3 className="card-title"><MapPin size={18} /> Delivery address</h3>
            <p>{formatAddress(order.address)}</p>
          </section>
          <section className="card">
            <h3 className="card-title"><CreditCard size={18} /> Payment</h3>
            <div className="summary-row"><span>Status</span><StatusBadge status={order.paymentStatus} kind="payment" /></div>
            {payment?.paymentStatus === "SUCCESS" && <>
              <div className="summary-row"><span>Method</span><span>{payment.paymentMethod}</span></div>
              {payment.razorpayPaymentId && <div className="summary-row"><span>Reference</span><span className="mono">{payment.razorpayPaymentId}</span></div>}
            </>}
            {payment?.paymentStatus === "FAILED" && payment.failureReason && <p className="muted small">Last attempt: {payment.failureReason}</p>}
            <div className="summary-row"><span>Amount</span><b>{formatPrice(order.totalAmount)}</b></div>
          </section>
        </aside>
      </div>
      {ratingModal}
    </div>
  );
}
