import { restaurantService } from "../../services";
import { restaurantImage } from "../../utils/images";
import EntityAdmin from "./EntityAdmin";

const URL_PATTERN = /^https?:\/\/.+/;

const FIELDS = [
  { name: "name", label: "Name", required: true, wide: true },
  { name: "cuisines", label: "Cuisines", placeholder: "e.g. North Indian, Tandoor" },
  { name: "deliveryTime", label: "Delivery time (mins)", type: "number", placeholder: "e.g. 30", pattern: /^(?:[5-9]|[1-9]\d|1[0-7]\d|180)$/, patternMessage: "Enter minutes between 5 and 180" },
  { name: "address", label: "Address / Area" },
  { name: "phone", label: "Phone", type: "tel", pattern: /^[0-9+ -]{7,15}$/, patternMessage: "Please enter a valid phone number" },
  { name: "imageUrl", label: "Cover image URL", wide: true, placeholder: "https://...", pattern: URL_PATTERN, patternMessage: "Image URL must start with http:// or https://" },
  { name: "description", label: "Description", type: "textarea", wide: true }
];

const COLUMNS = [
  { key: "name", label: "Restaurant", render: (r) => (
    <div className="cell-food"><img src={restaurantImage(r, 120)} alt="" /><div className="cell-stack"><b>{r.name}</b><small className="muted">{r.cuisines}</small></div></div>
  ) },
  { key: "deliveryTime", label: "Delivery", render: (r) => (r.deliveryTime ? `${r.deliveryTime}–${r.deliveryTime + 10} mins` : "—") },
  { key: "address", label: "Address", muted: true },
  { key: "phone", label: "Phone", muted: true }
];

export default function AdminRestaurants() {
  return (
    <EntityAdmin
      title="Restaurants"
      singular="Restaurant"
      service={restaurantService}
      fields={FIELDS}
      columns={COLUMNS}
      deleteHint="Restaurants with foods on their menu can't be deleted. Remove those foods first, or mark the restaurant inactive so customers can't order from it."
    />
  );
}
