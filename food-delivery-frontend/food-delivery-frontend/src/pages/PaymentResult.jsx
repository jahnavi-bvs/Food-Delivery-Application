import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, XCircle, ArrowRight, RotateCcw } from "lucide-react";
import { orderService } from "../services";
import { ErrorState, PageLoader, StatusBadge } from "../components/ui";
import { formatPrice } from "../utils/format";

// The screen always reflects the order's real state from the server, not just the route.
export default function PaymentResult() {
  const { orderId } = useParams();
  const { state } = useLocation();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  const load = () => { setError(null); orderService.byId(orderId).then(setOrder).catch(setError); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [orderId]);

  if (error) return <div className="container page"><ErrorState error={error} onRetry={load} /></div>;
  if (!order) return <PageLoader label="Checking payment status..." />;

  const success = order.status === "CONFIRMED" && order.paymentStatus === "SUCCESS";

  return (
    <div className="container page narrow">
      <div className={`card result-card ${success ? "is-success" : "is-failed"}`}>
        <div className="result-icon">{success ? <CheckCircle2 size={56} /> : <XCircle size={56} />}</div>
        <p className="kicker">{success ? "Payment successful" : "Payment not completed"}</p>
        <h1>{success ? "Your order is confirmed!" : "Your payment didn't go through"}</h1>
        <p className="muted">
          {success
            ? "We've verified your payment and sent your order to the restaurant."
            : state?.reason || "No money has been taken for this attempt. Your order is saved — you can try paying again."}
        </p>

        <div className="result-summary">
          <div><span>Order</span><b>#{order.id}</b></div>
          <div><span>Amount</span><b>{formatPrice(order.totalAmount)}</b></div>
          <div><span>Order status</span><StatusBadge status={order.status} /></div>
          <div><span>Payment</span><StatusBadge status={order.paymentStatus} kind="payment" /></div>
        </div>

        <div className="result-actions">
          {success ? (
            <>
              <Link to={`/orders/${order.id}`} className="btn btn-primary">View order <ArrowRight size={17} /></Link>
              <Link to="/menu" className="btn btn-outline">Order more</Link>
            </>
          ) : (
            <>
              <Link to={`/payment/${order.id}`} className="btn btn-primary"><RotateCcw size={17} /> Try again</Link>
              <Link to={`/orders/${order.id}`} className="btn btn-outline">View order</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
