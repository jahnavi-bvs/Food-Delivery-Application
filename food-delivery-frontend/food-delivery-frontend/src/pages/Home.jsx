import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Clock, ShieldCheck, ArrowRight, ChevronLeft, ChevronRight, Leaf, Star, Zap } from "lucide-react";
import FoodCard, { FoodCardSkeleton } from "../components/FoodCard";
import RestaurantCard, { RestaurantCardSkeleton } from "../components/RestaurantCard";
import { EmptyState, ErrorState, SectionHeader } from "../components/ui";
import { useStorefront } from "../hooks/useStorefront";
import { categoryImage } from "../utils/images";

const HERO_DISHES = [
  { id: "1631515243349-e0cb75fb8d3a", label: "Dum Biryani" },
  { id: "1668236543090-82eba5ee5976", label: "Masala Dosa" },
  { id: "1578985545062-69928b1d9587", label: "Truffle Cake" }
];
const heroImg = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const FILTERS = [
  { key: "veg", label: "Pure Veg", icon: Leaf, test: (r, s) => s?.allVeg && s.dishes > 0 },
  { key: "fast", label: "Under 30 mins", icon: Zap, test: (r) => r.deliveryTime && r.deliveryTime <= 30 },
  { key: "rated", label: "Rating 4.0+", icon: Star, test: (r, s) => s?.rating >= 4 }
];

function Rail({ children, label }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="rail">
      <button className="rail-btn left" aria-label={`Scroll ${label} left`} onClick={() => scroll(-1)}><ChevronLeft size={18} /></button>
      <div className="rail-track" ref={ref}>{children}</div>
      <button className="rail-btn right" aria-label={`Scroll ${label} right`} onClick={() => scroll(1)}><ChevronRight size={18} /></button>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { activeCategories, activeRestaurants, availableFoods, statsByRestaurant, ratingByFood, loading, error, reload } = useStorefront();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState([]);

  const topRestaurants = useMemo(() => [...activeRestaurants].sort((a, b) =>
    (statsByRestaurant[b.id]?.rating || 0) - (statsByRestaurant[a.id]?.rating || 0) ||
    (statsByRestaurant[b.id]?.available || 0) - (statsByRestaurant[a.id]?.available || 0)), [activeRestaurants, statsByRestaurant]);

  const exploreRestaurants = useMemo(() => topRestaurants.filter((r) =>
    filters.every((key) => FILTERS.find((f) => f.key === key).test(r, statsByRestaurant[r.id]))), [topRestaurants, filters, statsByRestaurant]);

  const score = (f) => (ratingByFood[f.id]?.averageRating || 0) * 10 + (ratingByFood[f.id]?.reviewCount || 0);
  const isSweet = (f) => /sweet|cake|pastr|dessert/i.test(f.category?.name || "");
  const popular = useMemo(() => [...availableFoods].filter((f) => !isSweet(f) && !/beverage|pizza/i.test(f.category?.name || ""))
    .sort((a, b) => score(b) - score(a) || a.id - b.id).slice(0, 8), [availableFoods, ratingByFood]); // eslint-disable-line react-hooks/exhaustive-deps
  const sweets = useMemo(() => availableFoods.filter(isSweet).slice(0, 10), [availableFoods]);

  const dessertCategory = activeCategories.find((c) => /cake/i.test(c.name));
  const toggle = (key) => setFilters((f) => (f.includes(key) ? f.filter((k) => k !== key) : [...f, key]));

  function submit(e) {
    e.preventDefault();
    navigate(`/menu${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`);
  }

  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">🍛 Biryani, dosa, chaat &amp; desserts — all in one place</span>
            <h1>Hungry? Get the <span>food you love</span> delivered.</h1>
            <p>Order from {activeRestaurants.length || "the best"} local restaurants serving authentic Indian food, Indo-Chinese, cakes and sweets.</p>
            <form className="hero-search" onSubmit={submit} role="search">
              <Search size={20} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search for biryani, paneer, dosa, cake..." aria-label="Search dishes" />
              <button className="btn btn-primary">Search</button>
            </form>
            <div className="hero-perks">
              <span><Clock size={17} /> Delivery in 20–50 mins</span>
              <span><ShieldCheck size={17} /> Verified secure payments</span>
            </div>
          </div>
          <div className="hero-collage" aria-hidden="true">
            {HERO_DISHES.map((d, i) => (
              <figure key={d.id} className={`collage-${i}`}>
                <img src={heroImg(d.id, i === 0 ? 700 : 420)} alt="" />
                <figcaption>{d.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="container section">
        <SectionHeader title="What's on your mind?" />
        {loading ? (
          <div className="cat-circles">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton cat-skeleton" />)}</div>
        ) : (
          <Rail label="categories">
            <div className="cat-circles">
              {activeCategories.map((c) => (
                <Link key={c.id} to={`/menu?category=${c.id}`} className="cat-circle">
                  <img src={categoryImage(c, 240)} alt="" loading="lazy" />
                  <span>{c.name}</span>
                </Link>
              ))}
            </div>
          </Rail>
        )}
      </section>

      <section className="container section">
        <SectionHeader title="Top restaurants near you" action={<Link to="/menu" className="link-arrow">Browse all dishes <ArrowRight size={16} /></Link>} />
        {loading ? (
          <div className="rest-grid">{Array.from({ length: 4 }).map((_, i) => <RestaurantCardSkeleton key={i} />)}</div>
        ) : (
          <Rail label="restaurants">
            <div className="rest-rail">{topRestaurants.slice(0, 8).map((r) => <RestaurantCard key={r.id} restaurant={r} stats={statsByRestaurant[r.id]} />)}</div>
          </Rail>
        )}
      </section>

      <section className="container section">
        <SectionHeader kicker="Most loved" title="Popular dishes" action={<Link to="/menu" className="link-arrow">See all <ArrowRight size={16} /></Link>} />
        {loading ? (
          <div className="food-grid">{Array.from({ length: 4 }).map((_, i) => <FoodCardSkeleton key={i} />)}</div>
        ) : popular.length ? (
          <div className="food-grid">{popular.map((f) => <FoodCard key={f.id} food={f} summary={ratingByFood[f.id]} />)}</div>
        ) : <EmptyState title="The menu is being prepared" text="Please check back soon." />}
      </section>

      {sweets.length > 0 && (
        <section className="container section">
          <SectionHeader kicker="Sweet tooth?" title="Cakes, pastries & mithai" action={<Link to={dessertCategory ? `/menu?category=${dessertCategory.id}` : "/menu"} className="link-arrow">View desserts <ArrowRight size={16} /></Link>} />
          <Rail label="desserts">
            <div className="food-rail">{sweets.map((f) => <FoodCard key={f.id} food={f} summary={ratingByFood[f.id]} />)}</div>
          </Rail>
        </section>
      )}

      <section className="container section">
        <SectionHeader title="Restaurants to explore" />
        <div className="chip-row filter-chips">
          {FILTERS.map(({ key, label, icon: Icon }) => (
            <button key={key} className={`chip ${filters.includes(key) ? "active" : ""}`} onClick={() => toggle(key)}>
              <Icon size={15} /> {label}
            </button>
          ))}
          {filters.length > 0 && <button className="chip" onClick={() => setFilters([])}>Clear</button>}
        </div>
        {loading ? (
          <div className="rest-grid">{Array.from({ length: 4 }).map((_, i) => <RestaurantCardSkeleton key={i} />)}</div>
        ) : exploreRestaurants.length ? (
          <div className="rest-grid">{exploreRestaurants.map((r) => <RestaurantCard key={r.id} restaurant={r} stats={statsByRestaurant[r.id]} />)}</div>
        ) : <EmptyState title="No restaurants match these filters" action={<button className="btn btn-outline" onClick={() => setFilters([])}>Clear filters</button>} />}
      </section>

      <section className="container section">
        <div className="promo-band">
          <div>
            <h2>Zero delivery fee</h2>
            <p>You pay exactly the menu price. Every payment is verified with Razorpay before your order is confirmed.</p>
          </div>
          <Link to="/menu" className="btn btn-light">Order now <ArrowRight size={17} /></Link>
        </div>
      </section>
    </>
  );
}
