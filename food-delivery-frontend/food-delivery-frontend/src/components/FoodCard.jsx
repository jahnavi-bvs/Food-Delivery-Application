import { Link } from "react-router-dom";
import { Store } from "lucide-react";
import AddButton from "./AddButton";
import { RatingPill, VegMark } from "./ui";
import { foodImage, onImageError } from "../utils/images";
import { formatPrice } from "../utils/format";

export default function FoodCard({ food, summary }) {
  const restaurantOpen = food.restaurant?.active !== false;
  const orderable = food.available && restaurantOpen;

  return (
    <article className={`food-card ${orderable ? "" : "is-unavailable"}`}>
      <Link to={`/food/${food.id}`} className="food-card-media">
        <img src={foodImage(food, 600)} alt={food.name} loading="lazy" onError={onImageError(food, 600)} />
        <span className="food-card-gradient" />
        <span className="food-card-price-tag">{formatPrice(food.price)}</span>
        {!orderable && <span className="unavailable-overlay">{food.available ? "Restaurant closed" : "Currently unavailable"}</span>}
      </Link>
      <div className="food-card-body">
        <div className="food-card-top">
          <VegMark veg={food.veg} />
          <Link to={`/food/${food.id}`} className="food-card-name">{food.name}</Link>
          <RatingPill summary={summary} />
        </div>
        <p className="food-card-desc">{food.description || "Freshly prepared and delivered hot."}</p>
        <div className="food-card-foot">
          <Link to={`/restaurant/${food.restaurant?.id}`} className="food-card-restaurant"><Store size={14} /> {food.restaurant?.name || "Partner restaurant"}</Link>
          <AddButton food={food} disabled={!orderable} />
        </div>
      </div>
    </article>
  );
}

export function FoodCardSkeleton() {
  return (
    <div className="food-card skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-media" />
      <div className="food-card-body">
        <div className="skeleton skeleton-line w-70" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line w-40" />
      </div>
    </div>
  );
}
