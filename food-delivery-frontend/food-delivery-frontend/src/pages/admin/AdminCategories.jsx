import { categoryService } from "../../services";
import { categoryImage } from "../../utils/images";
import EntityAdmin from "./EntityAdmin";

const FIELDS = [
  { name: "name", label: "Name", required: true, wide: true },
  { name: "imageUrl", label: "Image URL", wide: true, placeholder: "https://...", pattern: /^https?:\/\/.+/, patternMessage: "Image URL must start with http:// or https://" },
  { name: "description", label: "Description", type: "textarea", wide: true }
];

const COLUMNS = [
  { key: "name", label: "Category", render: (c) => (
    <div className="cell-food"><img className="round" src={categoryImage(c, 120)} alt="" /><b>{c.name}</b></div>
  ) },
  { key: "description", label: "Description", muted: true }
];

export default function AdminCategories() {
  return (
    <EntityAdmin
      title="Categories"
      singular="Category"
      service={categoryService}
      fields={FIELDS}
      columns={COLUMNS}
      deleteHint="Categories that still contain foods can't be deleted. Move those foods first, or mark the category inactive."
    />
  );
}
