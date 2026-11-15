import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, PackageCheck, ArrowRight } from "lucide-react";

export default function OrderSuccess() {
  const { state } = useLocation();
  const order = state?.order;
  return <main className="success-page">
    <div className="success-card">
      <div className="success-icon"><CheckCircle2 size={48}/></div>
      <p className="section-kicker">ORDER CONFIRMED</p>
      <h1>Your food is on its way!</h1>
      <p>Payment was successful and your order has been confirmed.</p>
      {order && <div className="success-order">
        <div><span>Order ID</span><b>#{order.id}</b></div>
        <div><span>Amount</span><b>₹{Number(order.totalAmount).toFixed(0)}</b></div>
        <div><span>Status</span><b className="status confirmed"><PackageCheck size={15}/> {order.status}</b></div>
      </div>}
      <div className="success-actions"><Link className="primary-btn" to={`/orders/${order?.id||""}`}>Track order <ArrowRight size={18}/></Link><Link className="secondary-btn" to="/">Order more</Link></div>
    </div>
  </main>
}