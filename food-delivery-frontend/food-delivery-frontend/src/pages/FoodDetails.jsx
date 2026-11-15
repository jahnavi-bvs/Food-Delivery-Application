import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ShoppingBag, Store, MapPin, Phone, MessageSquare, CheckCircle2, XCircle } from "lucide-react";
import { foodService, reviewService } from "../services";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import RatingForm from "../components/RatingForm";
import { BackLink, EmptyState, ErrorState, PageLoader, QuantityStepper, Spinner, Stars, VegMark } from "../components/ui";
import { foodImage, onImageError } from "../utils/images";
import { formatPrice, formatShortDate, initials } from "../utils/format";

export default function FoodDetails() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { add, isBusy } = useCart();

  const [food, setFood] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [eligibility, setEligibility] = useState(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([foodService.byId(id), reviewService.byFood(id)])
      .then(([f, r]) => { setFood(f); setReviews(r || []); })
      .catch(setError)
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [id]);

  useEffect(() => {
    if (!isAuthenticated) { setEligibility(null); return; }
    reviewService.eligibility(id).then(setEligibility).catch(() => setEligibility(null));
  }, [id, isAuthenticated]);

  const average = useMemo(
    () => (reviews.length ? reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length : 0),
    [reviews]
  );

  if (loading) return <PageLoader label="Loading dish..." />;
  if (error) return <div className="container page">{error.status === 404 ? <EmptyState title="Dish not found" text="This dish may have been removed." action={<Link className="btn btn-primary" to="/menu">Browse menu</Link>} /> : <ErrorState error={error} onRetry={load} />}</div>;

  const restaurantOpen = food.restaurant?.active !== false;
  const orderable = food.available && restaurantOpen;

  return (
    <div className="container page">
      <BackLink to="/menu">Back to menu</BackLink>

      <div className="detail-grid">
        <div className="detail-media">
          <img src={foodImage(food, 1100)} alt={food.name} onError={onImageError(food, 1100)} />
        </div>

        <div className="detail-info">
          <div className="detail-tags">
            {food.veg != null && <span className={`tag ${food.veg ? "tag-success" : "tag-danger"}`}><VegMark veg={food.veg} size={13} /> {food.veg ? "Veg" : "Non-veg"}</span>}
            {food.category?.name && <span className="tag">{food.category.name}</span>}
            {orderable
              ? <span className="tag tag-success"><CheckCircle2 size={14} /> Available</span>
              : <span className="tag tag-muted"><XCircle size={14} /> {food.available ? "Restaurant closed" : "Unavailable"}</span>}
          </div>
          <h1>{food.name}</h1>
          <div className="detail-rating">
            <Stars value={average} size={16} />
            <span>{reviews.length ? `${average.toFixed(1)} · ${reviews.length} review${reviews.length > 1 ? "s" : ""}` : "No reviews yet"}</span>
          </div>
          <p className="detail-desc">{food.description || "A delicious dish freshly prepared for your order."}</p>

          <div className="detail-buy">
            <span className="detail-price">{formatPrice(food.price)}</span>
            {orderable && <QuantityStepper value={quantity} min={1} onChange={(q) => setQuantity(Math.max(1, q))} />}
            <button className="btn btn-primary btn-lg" disabled={!orderable || isBusy(`food-${food.id}`)} onClick={async () => { if (await add(food, quantity)) setQuantity(1); }}>
              {isBusy(`food-${food.id}`) ? <Spinner size={18} light /> : <><ShoppingBag size={18} /> Add to cart · {formatPrice(food.price * quantity)}</>}
            </button>
          </div>

          {food.restaurant && (
            <Link to={`/restaurant/${food.restaurant.id}`} className="restaurant-box">
              <div className="restaurant-box-icon"><Store size={22} /></div>
              <div>
                <b>{food.restaurant.name}</b>
                {food.restaurant.description && <p>{food.restaurant.description}</p>}
                <div className="restaurant-meta">
                  {food.restaurant.address && <span><MapPin size={14} /> {food.restaurant.address}</span>}
                  {food.restaurant.phone && <span><Phone size={14} /> {food.restaurant.phone}</span>}
                </div>
              </div>
            </Link>
          )}
        </div>
      </div>

      <section className="reviews">
        <div className="reviews-summary">
          <p className="kicker">Ratings & reviews</p>
          <div className="big-rating">{reviews.length ? average.toFixed(1) : "—"}</div>
          <Stars value={average} size={18} />
          <p className="muted">{reviews.length} review{reviews.length === 1 ? "" : "s"}</p>
        </div>

        <div className="reviews-main">
          {!isAuthenticated ? (
            <div className="notice"><MessageSquare size={18} /> <span><Link to="/login" state={{ from: `/food/${id}` }}>Sign in</Link> to rate dishes you have ordered.</span></div>
          ) : eligibility?.canReview ? (
            <RatingForm
              foodId={food.id}
              foodName={food.name}
              onSubmitted={(review) => {
                setReviews((list) => [review, ...list]);
                setEligibility({ canReview: false, reason: "You have already reviewed this food" });
              }}
            />
          ) : eligibility?.reason ? (
            <div className="notice">
              <MessageSquare size={18} />
              <span>
                {eligibility.reason}
                {/payment/i.test(eligibility.reason) && <> — <Link to="/orders">go to My orders</Link></>}
                {/^Order this dish/i.test(eligibility.reason) && <>. Ratings unlock once your order is paid and confirmed.</>}
              </span>
            </div>
          ) : null}

          <div className="review-list">
            {reviews.length ? reviews.map((r) => (
              <article key={r.id} className="review">
                <span className="avatar avatar-soft">{initials(r.user?.name)}</span>
                <div>
                  <div className="review-head">
                    <b>{r.user?.name || "Customer"}</b>
                    <small className="muted">{formatShortDate(r.reviewDate)}</small>
                  </div>
                  <Stars value={r.rating} />
                  <p>{r.comment}</p>
                </div>
              </article>
            )) : <p className="muted">No reviews yet — order it and be the first to share your thoughts.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
