import { useEffect, useState } from "react";
import { api } from "../api";
import { ShieldCheck, RefreshCw } from "lucide-react";

export default function Admin({showToast}) {
  const [orders,setOrders]=useState([]);
  const load=()=>api.admin.orders().then(setOrders).catch(e=>showToast(e.message,"error"));
  useEffect(load,[]);
  async function update(id,status){try{const o=await api.admin.status(id,status);setOrders(p=>p.map(x=>x.id===id?o:x));showToast(`Order #${id} updated.`)}catch(e){showToast(e.message,"error")}}
  return <main className="container admin-page">
    <div className="admin-head"><div><p className="section-kicker">MANAGEMENT</p><h1>Admin orders</h1><p>Manage the backend's customer orders and the supported order states.</p></div><button className="secondary-btn" onClick={load}><RefreshCw size={17}/> Refresh</button></div>
    <div className="admin-note"><ShieldCheck size={18}/> Supported order status flow: <b>PLACED → CONFIRMED</b></div>
    <div className="admin-table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Address</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {orders.map(o=><tr key={o.id}><td>#{o.id}</td><td>{o.user?.email||"—"}</td><td>{o.address?.city||"—"}</td><td>₹{Number(o.totalAmount).toFixed(0)}</td><td><span className={`status ${o.status.toLowerCase()}`}>{o.status}</span></td><td>{o.status==="PLACED"?<button className="small-btn" onClick={()=>update(o.id,"CONFIRMED")}>Confirm</button>:<span className="muted">Confirmed</span>}</td></tr>)}
    </tbody></table>{!orders.length&&<div className="empty-state"><h3>No orders</h3></div>}</div>
  </main>
}