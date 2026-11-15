import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { Lock, ShieldCheck, MapPin, AlertTriangle, CreditCard, Info } from "lucide-react";
import { orderService, paymentService } from "../services";
import { useToast } from "../context/ToastContext";
import { useRazorpay } from "../hooks/useRazorpay";
import { ErrorState, PageLoader, Spinner, StatusBadge } from "../components/ui";
import { formatAddress, formatPrice } from "../utils/format";

export default function Payment() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const loadRazorpay = useRazorpay();

  const [order, setOrder] = useState(null);
  const [gatewayEnabled, setGatewayEnabled] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stage, setStage] = useState("idle"); // idle | opening | checkout | verifying
  const [message, setMessage] = useState("");
  const busyRef = useRef(false);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([orderService.byId(orderId), paymentService.config().catch(() => ({ enabled: false }))])
      .then(([o, cfg]) => { setOrder(o); setGatewayEnabled(!!cfg?.enabled); })
      .catch(setError)
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [orderId]);

  async function startPayment() {
    if (busyRef.current) return;
    busyRef.current = true;
    setMessage("");
    setStage("opening");

    try {
      // 1. Server creates (or reuses) the Razorpay order for the exact order total
      const rz = await paymentService.createRazorpayOrder(order.id);
      if (rz.paymentStatus === "SUCCESS") {
        navigate(`/payment/${order.id}/success`, { replace: true });
        return;
      }

      if (!(await loadRazorpay())) throw new Error("Could not load Razorpay. Check your internet connection and try again.");

      let failed = null;
      let finished = false;

      const checkout = new window.Razorpay({
        key: rz.keyId,
        order_id: rz.razorpayOrderId,
        amount: rz.amount,
        currency: rz.currency,
        name: "Foodify",
        description: `Order #${order.id}`,
        prefill: { name: rz.customerName || "", email: rz.customerEmail || "", contact: rz.customerPhone || "" },
        theme: { color: "#E2521F" },
        retry: { enabled: true },
        // 2. Checkout succeeded -> server verifies signature + payment with Razorpay
        handler: async (response) => {
          finished = true;
          setStage("verifying");
          try {
            await paymentService.verify({
              orderId: order.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            });
            navigate(`/payment/${order.id}/success`, { replace: true });
          } catch (err) {
            navigate(`/payment/${order.id}/failed`, { replace: true, state: { reason: err.message } });
          }
        },
        modal: {
          ondismiss: async () => {
            if (finished) return;
            const reason = failed || "Payment was cancelled before completion";
            await paymentService.reportFailure({ orderId: order.id, razorpayOrderId: rz.razorpayOrderId, reason }).catch(() => {});
            if (failed) {
              navigate(`/payment/${order.id}/failed`, { replace: true, state: { reason } });
            } else {
              setStage("idle");
              setMessage("Payment cancelled. Your order is saved — you can pay whenever you're ready.");
              busyRef.current = false;
            }
          }
        }
      });

      // A failed attempt inside Checkout (customer may still retry in the same window)
      checkout.on("payment.failed", (resp) => {
        failed = resp?.error?.description || "Payment failed";
        paymentService.reportFailure({
          orderId: order.id,
          razorpayOrderId: rz.razorpayOrderId,
          razorpayPaymentId: resp?.error?.metadata?.payment_id,
          reason: failed
        }).catch(() => {});
        toast.error(failed);
      });

      setStage("checkout");
      checkout.open();
    } catch (err) {
      toast.error(err.message);
      setMessage(err.message);
      setStage("idle");
      busyRef.current = false;
    }
  }

  if (loading) return <PageLoader label="Loading your order..." />;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={load} /></div>;
  if (order.status === "CONFIRMED" || order.paymentStatus === "SUCCESS") return <Navigate to={`/orders/${order.id}`} replace />;

  const busy = stage !== "idle";

  return (
    <div className="container page narrow">
      <div className="steps">
        <span className="step done">✓ Cart</span>
        <span className="step done">✓ Address</span>
        <span className="step active">3 Payment</span>
      </div>

      <div className="card payment-card">
        <div className="payment-head">
          <div>
            <p className="kicker">Order #{order.id}</p>
            <h1>Complete your payment</h1>
          </div>
          <StatusBadge status={order.paymentStatus} kind="payment" />
        </div>

        <div className="payment-amount">
          <span>Amount payable</span>
          <strong>{formatPrice(order.totalAmount)}</strong>
        </div>

        <div className="payment-items">
          {order.items?.map((i) => (
            <div key={i.id}><span>{i.quantity} × {i.food?.name}</span><span>{formatPrice(i.price * i.quantity)}</span></div>
          ))}
        </div>

        {order.address && <div className="summary-address"><MapPin size={16} /><span>{formatAddress(order.address)}</span></div>}

        {order.paymentStatus === "FAILED" && stage === "idle" && !message && (
          <div className="alert alert-warning"><AlertTriangle size={17} /> Your previous payment attempt didn't go through. You can try again.</div>
        )}
        {message && <div className="alert alert-info"><Info size={17} /> {message}</div>}

        {gatewayEnabled === false ? (
          <div className="alert alert-warning">
            <AlertTriangle size={17} />
            <span>Online payment isn't enabled on the server yet. Your order is saved as <b>PLACED</b> — you can complete payment later from <Link to="/orders">My orders</Link>.</span>
          </div>
        ) : (
          <button className="btn btn-primary btn-lg btn-block" disabled={busy} onClick={startPayment}>
            {stage === "verifying" ? <><Spinner size={18} light /> Verifying payment...</>
              : busy ? <><Spinner size={18} light /> Opening secure checkout...</>
              : <><Lock size={17} /> Pay {formatPrice(order.totalAmount)} securely</>}
          </button>
        )}

        <div className="payment-trust">
          <span><ShieldCheck size={16} /> Verified by our server before confirmation</span>
          <span><CreditCard size={16} /> UPI, cards, netbanking & wallets via Razorpay</span>
        </div>
      </div>

      <p className="center muted small"><Link to={`/orders/${order.id}`}>View order details</Link> · <Link to="/orders">My orders</Link></p>
    </div>
  );
}
