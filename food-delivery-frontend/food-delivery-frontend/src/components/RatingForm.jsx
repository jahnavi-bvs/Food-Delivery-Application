import { useState } from "react";
import { Star } from "lucide-react";
import { reviewService } from "../services";
import { useToast } from "../context/ToastContext";
import { Spinner } from "./ui";

const MAX_COMMENT = 500;
const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

// Star picker + comment. Hover preview only for real mouse pointers (touch taps select directly).
export function StarPicker({ value, onChange, size = 30 }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="star-input" role="radiogroup" aria-label="Rating" onPointerLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          className={n <= shown ? "on" : ""}
          onPointerEnter={(e) => e.pointerType === "mouse" && setHover(n)}
          onClick={() => { setHover(0); onChange(n); }}
        >
          <Star size={size} fill="currentColor" />
        </button>
      ))}
      <span className="star-label">{LABELS[shown]}</span>
    </div>
  );
}

export default function RatingForm({ foodId, foodName, onSubmitted, compact }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!rating) { setError("Please choose a star rating"); return; }
    if (!comment.trim()) { setError("Please write a short comment"); return; }
    setError("");
    setSubmitting(true);
    try {
      const review = await reviewService.add(foodId, rating, comment.trim());
      toast.success("Thanks for your rating!");
      onSubmitted?.(review);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className={`review-form ${compact ? "" : "card"}`} onSubmit={submit} noValidate>
      {!compact && <h3>Rate {foodName || "this dish"}</h3>}
      <StarPicker value={rating} onChange={(n) => { setRating(n); setError(""); }} />
      <textarea
        value={comment}
        maxLength={MAX_COMMENT}
        onChange={(e) => { setComment(e.target.value); setError(""); }}
        placeholder="How was the taste, portion and packaging?"
        rows={4}
        aria-label="Your review"
      />
      {error && <small className="field-error">{error}</small>}
      <div className="review-form-foot">
        <small className="muted">{comment.length}/{MAX_COMMENT}</small>
        <button className="btn btn-primary" disabled={submitting}>{submitting ? <Spinner size={16} light /> : "Submit rating"}</button>
      </div>
    </form>
  );
}
