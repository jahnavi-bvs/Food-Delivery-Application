import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import AddButton from "./AddButton";
import { VegMark } from "./ui";
import { foodImage, onImageError } from "../utils/images";
import { formatPrice } from "../utils/format";

// Menu row: details on the left, photo with ADD button on the right
export default function DishRow({ food, summary, restaurantOpen = true }) {
  const orderable = food.available && restaurantOpen;
  return (
    <article className={`dish-row ${orderable ? "" : "is-unavailable"}`}>
      <div className="dish-info">
        <VegMark veg={food.veg} />
        <Link to={`/food/${food.id}`} className="dish-name">{food.name}</Link>
        <span className="dish-price">{formatPrice(food.price)}</span>
        {summary?.reviewCount > 0 && (
          <span className="dish-rating"><Star size={12} fill="currentColor" /> {Number(summary.averageRating).toFixed(1)} <small>({summary.reviewCount})</small></span>
        )}
        {food.description && <p className="dish-desc">{food.description}</p>}
      </div>
      <div className="dish-media">
        <Link to={`/food/${food.id}`}>
          <img src={foodImage(food, 300)} alt={food.name} loading="lazy" onError={onImageError(food, 300)} />
        </Link>
        <AddButton food={food} disabled={!orderable} />
      </div>
    </article>
  );
}
