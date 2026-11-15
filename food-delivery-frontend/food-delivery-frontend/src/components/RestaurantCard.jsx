import { Link } from "react-router-dom";
import { Star, Clock, Leaf } from "lucide-react";
import { restaurantImage } from "../utils/images";
import { formatPrice } from "../utils/format";

export default function RestaurantCard({ restaurant, stats }) {
  const closed = !restaurant.active;
  return (
    <Link to={`/restaurant/${restaurant.id}`} className={`rest-card ${closed ? "is-closed" : ""}`}>
      <div className="rest-card-media">
        <img src={restaurantImage(restaurant, 700)} alt={restaurant.name} loading="lazy" />
        <div className="rest-card-shade" />
        {stats?.minPrice != null && <span className="rest-card-offer">Dishes from {formatPrice(stats.minPrice)}</span>}
        {closed && <span className="rest-card-closed">Currently closed</span>}
      </div>
      <div className="rest-card-body">
        <h3>{restaurant.name}</h3>
        <div className="rest-card-meta">
          {stats?.rating
            ? <span className="rest-rating"><Star size={12} fill="currentColor" /> {stats.rating.toFixed(1)}</span>
            : <span className="rest-rating is-new">New</span>}
          {restaurant.deliveryTime && <span><Clock size={14} /> {restaurant.deliveryTime}–{restaurant.deliveryTime + 10} mins</span>}
          {stats?.allVeg && stats.dishes > 0 && <span className="pure-veg"><Leaf size={13} /> Pure veg</span>}
        </div>
        <p className="rest-card-cuisines">{restaurant.cuisines || [...(stats?.categories || [])].join(", ") || restaurant.description}</p>
        {restaurant.address && <p className="rest-card-area">{restaurant.address}</p>}
      </div>
    </Link>
  );
}

export function RestaurantCardSkeleton() {
  return (
    <div className="rest-card" aria-hidden="true">
      <div className="skeleton rest-card-media" />
      <div className="rest-card-body"><div className="skeleton skeleton-line w-70" /><div className="skeleton skeleton-line w-40" /></div>
    </div>
  );
}
