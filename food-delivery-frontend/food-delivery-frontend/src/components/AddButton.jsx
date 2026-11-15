import { Minus, Plus } from "lucide-react";
import { useCart } from "../context/CartContext";
import { Spinner } from "./ui";

// "ADD" button that turns into a - qty + stepper once the dish is in the cart
export default function AddButton({ food, disabled }) {
  const { add, update, itemFor, isBusy } = useCart();
  const item = itemFor(food.id);
  const busy = isBusy(`food-${food.id}`) || (item && isBusy(`item-${item.id}`));

  if (disabled) return <button className="add-pill" disabled>{food.available ? "CLOSED" : "SOLD OUT"}</button>;

  if (!item) {
    return (
      <button className="add-pill" disabled={busy} onClick={(e) => { e.preventDefault(); add(food, 1); }} aria-label={`Add ${food.name}`}>
        {busy ? <Spinner size={14} /> : <>ADD <Plus size={14} strokeWidth={3} /></>}
      </button>
    );
  }

  return (
    <div className="add-pill is-stepper" onClick={(e) => e.preventDefault()}>
      <button aria-label="Decrease" disabled={busy} onClick={() => update(item, item.quantity - 1)}><Minus size={14} strokeWidth={3} /></button>
      <span>{busy ? <Spinner size={12} /> : item.quantity}</span>
      <button aria-label="Increase" disabled={busy || item.quantity >= 50} onClick={() => update(item, item.quantity + 1)}><Plus size={14} strokeWidth={3} /></button>
    </div>
  );
}
