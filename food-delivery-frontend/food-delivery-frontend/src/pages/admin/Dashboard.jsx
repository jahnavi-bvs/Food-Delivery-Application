import { useMemo } from "react";
import { Link } from "react-router-dom";
import { IndianRupee, ReceiptText, Clock, UtensilsCrossed, Store, Tags, ArrowRight } from "lucide-react";
import { adminService, categoryService, foodService, restaurantService } from "../../services";
import { useAsync } from "../../hooks/useAsync";
import { ErrorState, PageLoader, StatusBadge } from "../../components/ui";
import { formatDate, formatPrice } from "../../utils/format";

// Overview built from the existing admin + catalogue APIs
export default function Dashboard() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [orders, foods, restaurants, categories] = await Promise.all([
      adminService.orders(), foodService.all(), restaurantService.all(), categoryService.all()
    ]);
    return { orders: orders || [], foods: foods || [], restaurants: restaurants || [], categories: categories || [] };
  }, []);

  const stats = useMemo(() => {
    if (!data) return null;
    const paid = data.orders.filter((o) => o.paymentStatus === "SUCCESS");
    const today = new Date().toDateString();
    return {
      revenue: paid.reduce((s, o) => s + Number(o.totalAmount || 0), 0),
      totalOrders: data.orders.length,
      confirmed: data.orders.filter((o) => o.status === "CONFIRMED").length,
      placed: data.orders.filter((o) => o.status === "PLACED").length,
      todayOrders: data.orders.filter((o) => o.orderDate && new Date(o.orderDate).toDateString() === today).length,
      foods: data.foods.length,
      availableFoods: data.foods.filter((f) => f.available).length,
      restaurants: data.restaurants.length,
      activeRestaurants: data.restaurants.filter((r) => r.active).length,
      categories: data.categories.length
    };
  }, [data]);

  if (loading) return <PageLoader label="Loading dashboard..." />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const cards = [
    { label: "Verified revenue", value: formatPrice(stats.revenue), sub: "From payments marked SUCCESS", icon: IndianRupee, tone: "orange" },
    { label: "Total orders", value: stats.totalOrders, sub: `${stats.todayOrders} today`, icon: ReceiptText, tone: "blue" },
    { label: "Confirmed", value: stats.confirmed, sub: "Paid & confirmed", icon: ReceiptText, tone: "green" },
    { label: "Awaiting payment", value: stats.placed, sub: "Status PLACED", icon: Clock, tone: "amber" }
  ];

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div><h1>Dashboard</h1><p className="muted">Overview of your store</p></div>
        <button className="btn btn-outline btn-sm" onClick={reload}>Refresh</button>
      </div>

      <div className="stat-grid">
        {cards.map(({ label, value, sub, icon: Icon, tone }) => (
          <div key={label} className={`stat-card tone-${tone}`}>
            <span className="stat-icon"><Icon size={20} /></span>
            <div><small>{label}</small><strong>{value}</strong><span>{sub}</span></div>
          </div>
        ))}
      </div>

      <div className="admin-two-col">
        <section className="card">
          <div className="card-head"><h2>Recent orders</h2><Link to="/admin/orders" className="link-arrow">All orders <ArrowRight size={15} /></Link></div>
          {data.orders.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
                <tbody>
                  {data.orders.slice(0, 6).map((o) => (
                    <tr key={o.id}>
                      <td><b>#{o.id}</b></td>
                      <td>{o.user?.name || o.user?.email}</td>
                      <td className="muted">{formatDate(o.orderDate)}</td>
                      <td>{formatPrice(o.totalAmount)}</td>
                      <td><StatusBadge status={o.paymentStatus} kind="payment" /></td>
                      <td><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="muted">No orders yet.</p>}
        </section>

        <section className="card">
          <div className="card-head"><h2>Catalogue</h2></div>
          <div className="catalog-stats">
            <Link to="/admin/foods"><UtensilsCrossed size={18} /><div><b>{stats.foods} {stats.foods === 1 ? "food" : "foods"}</b><small>{stats.availableFoods} available</small></div><ArrowRight size={15} /></Link>
            <Link to="/admin/restaurants"><Store size={18} /><div><b>{stats.restaurants} {stats.restaurants === 1 ? "restaurant" : "restaurants"}</b><small>{stats.activeRestaurants} active</small></div><ArrowRight size={15} /></Link>
            <Link to="/admin/categories"><Tags size={18} /><div><b>{stats.categories} {stats.categories === 1 ? "category" : "categories"}</b><small>Organise your menu</small></div><ArrowRight size={15} /></Link>
          </div>
        </section>
      </div>
    </div>
  );
}
