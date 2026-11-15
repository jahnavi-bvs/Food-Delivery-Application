import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Star, Clock, MapPin, Phone, Search, Leaf, X } from "lucide-react";
import DishRow from "../components/DishRow";
import { BackLink, EmptyState, ErrorState, PageLoader } from "../components/ui";
import { useStorefront } from "../hooks/useStorefront";
import { restaurantImage } from "../utils/images";
import { formatPrice } from "../utils/format";

export default function Restaurant() {
  const { id } = useParams();
  const { foods, restaurants, ratingByFood, statsByRestaurant, loading, error, reload } = useStorefront();
  const [vegOnly, setVegOnly] = useState(false);
  const [query, setQuery] = useState("");

  const restaurant = restaurants.find((r) => String(r.id) === id);
  const stats = statsByRestaurant[id];

  // Menu grouped by category, available dishes first
  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = foods
      .filter((f) => String(f.restaurant?.id) === id)
      .filter((f) => !vegOnly || f.veg === true)
      .filter((f) => !q || f.name.toLowerCase().includes(q) || f.description?.toLowerCase().includes(q))
      .sort((a, b) => Number(b.available) - Number(a.available) || a.name.localeCompare(b.name));
    const groups = new Map();
    list.forEach((f) => {
      const key = f.category?.name || "Menu";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(f);
    });
    return [...groups.entries()];
  }, [foods, id, vegOnly, query]);

  if (loading) return <PageLoader label="Loading menu..." />;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;
  if (!restaurant) {
    return <div className="container page"><EmptyState title="Restaurant not found" text="It may have been removed." action={<Link to="/" className="btn btn-primary">Back to home</Link>} /></div>;
  }

  const open = restaurant.active;

  return (
    <div className="container page restaurant-page">
      <BackLink to="/">Home</BackLink>

      <header className="rest-hero">
        <img className="rest-hero-img" src={restaurantImage(restaurant, 1200)} alt={restaurant.name} />
        <div className="rest-hero-card">
          <div className="rest-hero-top">
            <div>
              <h1>{restaurant.name}</h1>
              <p className="rest-cuisines">{restaurant.cuisines || restaurant.description}</p>
            </div>
            {stats?.rating
              ? <div className="rating-box"><span><Star size={14} fill="currentColor" /> {stats.rating.toFixed(1)}</span><small>{stats.reviewCount} rating{stats.reviewCount > 1 ? "s" : ""}</small></div>
              : <div className="rating-box is-new"><span>NEW</span><small>No ratings yet</small></div>}
          </div>
          {restaurant.description && restaurant.cuisines && <p className="muted">{restaurant.description}</p>}
          <div className="rest-hero-meta">
            {restaurant.deliveryTime && <span><Clock size={15} /> {restaurant.deliveryTime}–{restaurant.deliveryTime + 10} mins</span>}
            {restaurant.address && <span><MapPin size={15} /> {restaurant.address}</span>}
            {restaurant.phone && <span><Phone size={15} /> {restaurant.phone}</span>}
            {stats?.minPrice != null && <span>Dishes from {formatPrice(stats.minPrice)}</span>}
          </div>
          {!open && <div className="alert alert-warning">This restaurant is not accepting orders right now.</div>}
        </div>
      </header>

      <div className="menu-toolbar">
        <div className="menu-search">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search in ${restaurant.name}`} aria-label="Search this menu" />
          {query && <button aria-label="Clear" onClick={() => setQuery("")}><X size={16} /></button>}
        </div>
        <label className="veg-toggle">
          <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} />
          <span className="veg-toggle-track"><Leaf size={11} /></span>
          Pure veg
        </label>
      </div>

      {sections.length > 1 && (
        <nav className="section-jump" aria-label="Menu sections">
          {sections.map(([name, items]) => <a key={name} href={`#sec-${name.replace(/\W+/g, "-")}`}>{name} <small>{items.length}</small></a>)}
        </nav>
      )}

      {sections.length ? sections.map(([name, items]) => (
        <section key={name} id={`sec-${name.replace(/\W+/g, "-")}`} className="menu-section">
          <h2>{name} <small>({items.length})</small></h2>
          {items.map((f) => <DishRow key={f.id} food={f} summary={ratingByFood[f.id]} restaurantOpen={open} />)}
        </section>
      )) : (
        <EmptyState icon={<Search size={28} />} title="No dishes found" text={vegOnly ? "No vegetarian dishes match. Try turning off Pure veg." : "Try a different search."} />
      )}
    </div>
  );
}
