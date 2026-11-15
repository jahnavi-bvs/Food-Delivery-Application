import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X, Leaf } from "lucide-react";
import FoodCard, { FoodCardSkeleton } from "../components/FoodCard";
import { EmptyState, ErrorState } from "../components/ui";
import { foodService } from "../services";
import { useCatalog } from "../hooks/useCatalog";

export default function Menu() {
  const [params, setParams] = useSearchParams();
  const { activeCategories, restaurants, ratingByFood } = useCatalog();

  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const restaurant = params.get("restaurant") || "";
  const sort = params.get("sort") || "";
  const minPrice = params.get("min") || "";
  const maxPrice = params.get("max") || "";
  const showUnavailable = params.get("all") === "1";
  const vegOnly = params.get("veg") === "1";

  const [searchInput, setSearchInput] = useState(search);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => setSearchInput(search), [search]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  // Debounce typing into the search box
  useEffect(() => {
    const t = setTimeout(() => searchInput !== search && setParam("search", searchInput.trim()), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const priceError = minPrice && maxPrice && Number(minPrice) > Number(maxPrice) ? "Min price is higher than max price" : "";

  const load = () => {
    if (priceError) return;
    setLoading(true);
    setError(null);
    foodService.filter({
      name: search || undefined,
      categoryId: category || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
      sort: sort || undefined,
      available: showUnavailable ? undefined : true
    })
      .then((data) => setFoods(data || []))
      .catch(setError)
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [search, category, sort, minPrice, maxPrice, showUnavailable]);

  // The backend filter has no restaurant parameter, so restaurant filtering is applied client-side
  // (veg flag is also filtered client-side)
  const visible = useMemo(
    () => foods
      .filter((f) => !restaurant || String(f.restaurant?.id) === restaurant)
      .filter((f) => !vegOnly || f.veg === true),
    [foods, restaurant, vegOnly]
  );

  const activeRestaurant = restaurants.find((r) => String(r.id) === restaurant);
  const hasFilters = search || category || restaurant || sort || minPrice || maxPrice || showUnavailable || vegOnly;

  return (
    <div className="container page">
      <div className="menu-head">
        <div>
          <p className="kicker">Menu</p>
          <h1>{activeRestaurant ? activeRestaurant.name : "Explore all dishes"}</h1>
          {activeRestaurant && <Link to={`/restaurant/${activeRestaurant.id}`} className="link-arrow">Open restaurant menu →</Link>}
        </div>
        <div className="menu-search">
          <Search size={18} />
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search dishes..." aria-label="Search dishes" />
          {searchInput && <button aria-label="Clear search" onClick={() => setSearchInput("")}><X size={16} /></button>}
        </div>
      </div>

      <div className="chip-row" role="tablist" aria-label="Categories">
        <button className={`chip ${!category ? "active" : ""}`} onClick={() => setParam("category", "")}>All</button>
        {activeCategories.map((c) => (
          <button key={c.id} className={`chip ${category === String(c.id) ? "active" : ""}`} onClick={() => setParam("category", category === String(c.id) ? "" : String(c.id))}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="menu-layout">
        <aside className={`filter-panel ${filtersOpen ? "open" : ""}`}>
          <div className="filter-panel-head">
            <h3><SlidersHorizontal size={17} /> Filters</h3>
            <button className="icon-btn mobile-only" onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X size={18} /></button>
          </div>

          <label className="field">
            <span>Restaurant</span>
            <select value={restaurant} onChange={(e) => setParam("restaurant", e.target.value)}>
              <option value="">All restaurants</option>
              {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}{r.active ? "" : " (closed)"}</option>)}
            </select>
          </label>

          <div className="field">
            <span>Price range (₹)</span>
            <div className="price-inputs">
              <input type="number" min="0" placeholder="Min" value={minPrice} onChange={(e) => setParam("min", e.target.value)} />
              <span>–</span>
              <input type="number" min="0" placeholder="Max" value={maxPrice} onChange={(e) => setParam("max", e.target.value)} />
            </div>
            {priceError && <small className="field-error">{priceError}</small>}
          </div>

          <label className="field">
            <span>Sort by</span>
            <select value={sort} onChange={(e) => setParam("sort", e.target.value)}>
              <option value="">Recommended</option>
              <option value="asc">Price: low to high</option>
              <option value="desc">Price: high to low</option>
            </select>
          </label>

          <label className="veg-toggle">
            <input type="checkbox" checked={vegOnly} onChange={(e) => setParam("veg", e.target.checked ? "1" : "")} />
            <span className="veg-toggle-track"><Leaf size={11} /></span>
            Pure veg only
          </label>

          <label className="toggle">
            <input type="checkbox" checked={showUnavailable} onChange={(e) => setParam("all", e.target.checked ? "1" : "")} />
            <span className="toggle-track" />
            Show unavailable dishes
          </label>

          {hasFilters && <button className="btn btn-ghost btn-block" onClick={() => { setSearchInput(""); setParams({}, { replace: true }); }}>Clear all filters</button>}
        </aside>

        <section className="menu-results">
          <div className="results-bar">
            <span>{loading ? "Searching..." : `${visible.length} dish${visible.length === 1 ? "" : "es"}`}</span>
            <button className="btn btn-outline btn-sm mobile-only" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={15} /> Filters</button>
          </div>

          {error ? <ErrorState error={error} onRetry={load} /> : loading ? (
            <div className="food-grid">{Array.from({ length: 6 }).map((_, i) => <FoodCardSkeleton key={i} />)}</div>
          ) : visible.length ? (
            <div className="food-grid">{visible.map((f) => <FoodCard key={f.id} food={f} summary={ratingByFood[f.id]} />)}</div>
          ) : (
            <EmptyState
              icon={<Search size={30} />}
              title="No dishes match your search"
              text="Try a different keyword, category or price range."
              action={hasFilters && <button className="btn btn-outline" onClick={() => { setSearchInput(""); setParams({}, { replace: true }); }}>Clear filters</button>}
            />
          )}
        </section>
      </div>
    </div>
  );
}
