import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { categoryService, foodService, restaurantService } from "../../services";
import { useAsync } from "../../hooks/useAsync";
import { useToast } from "../../context/ToastContext";
import { ConfirmDialog, EmptyState, ErrorState, Modal, PageLoader, Spinner, VegMark } from "../../components/ui";
import { foodImage, onImageError } from "../../utils/images";
import { formatPrice } from "../../utils/format";

const EMPTY = { name: "", description: "", price: "", imageUrl: "", available: true, veg: "", restaurantId: "", categoryId: "" };

function FoodForm({ initial, restaurants, categories, onSubmit, onCancel }) {
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    const err = {};
    if (!v.name.trim()) err.name = "Food name is required";
    if (!(Number(v.price) >= 1)) err.price = "Price must be at least 1";
    if (!v.restaurantId) err.restaurantId = "Select a restaurant";
    if (!v.categoryId) err.categoryId = "Select a category";
    if (v.imageUrl && !/^https?:\/\//.test(v.imageUrl.trim())) err.imageUrl = "Image URL must start with http:// or https://";
    setErrors(err);
    if (Object.keys(err).length) return;
    setSaving(true);
    try { await onSubmit(v); } catch (e2) { if (e2.errors) setErrors(e2.errors); } finally { setSaving(false); }
  }

  const fieldErr = (k) => errors[k] && <small className="field-error">{errors[k]}</small>;

  return (
    <form onSubmit={submit} noValidate>
      <div className="form-grid">
        <label className={`field span-2 ${errors.name ? "has-error" : ""}`}><span>Name</span><input value={v.name} onChange={set("name")} placeholder="e.g. Paneer Butter Masala" />{fieldErr("name")}</label>
        <label className="field span-2"><span>Description</span><textarea rows={3} value={v.description} onChange={set("description")} placeholder="Short, appetising description" /></label>
        <label className={`field ${errors.price ? "has-error" : ""}`}><span>Price (₹)</span><input type="number" min="1" step="0.01" value={v.price} onChange={set("price")} />{fieldErr("price")}</label>
        <label className="field"><span>Food type</span><select value={v.veg} onChange={set("veg")}><option value="">Not specified</option><option value="true">Veg</option><option value="false">Non-veg</option></select></label>
        <label className="toggle field-toggle"><input type="checkbox" checked={v.available} onChange={set("available")} /><span className="toggle-track" /> Available for ordering</label>
        <label className={`field ${errors.restaurantId ? "has-error" : ""}`}><span>Restaurant</span>
          <select value={v.restaurantId} onChange={set("restaurantId")}><option value="">Select restaurant</option>{restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>{fieldErr("restaurantId")}
        </label>
        <label className={`field ${errors.categoryId ? "has-error" : ""}`}><span>Category</span>
          <select value={v.categoryId} onChange={set("categoryId")}><option value="">Select category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{fieldErr("categoryId")}
        </label>
        <label className={`field span-2 ${errors.imageUrl ? "has-error" : ""}`}><span>Image URL (optional)</span><input value={v.imageUrl} onChange={set("imageUrl")} placeholder="https://..." />{fieldErr("imageUrl")}</label>
        {v.imageUrl && /^https?:\/\//.test(v.imageUrl) && <img className="image-preview span-2" src={v.imageUrl} alt="Preview" onError={onImageError({ name: v.name })} />}
      </div>
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={saving}>Cancel</button>
        <button className="btn btn-primary" disabled={saving}>{saving ? <Spinner size={16} light /> : "Save food"}</button>
      </div>
    </form>
  );
}

export default function AdminFoods() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync(async () => {
    const [foods, restaurants, categories] = await Promise.all([foodService.all(), restaurantService.all(), categoryService.all()]);
    return { foods: foods || [], restaurants: restaurants || [], categories: categories || [] };
  }, []);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const foods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.foods || []).filter((f) =>
      (!q || f.name?.toLowerCase().includes(q) || f.restaurant?.name?.toLowerCase().includes(q)) &&
      (!categoryFilter || String(f.category?.id) === categoryFilter));
  }, [data, search, categoryFilter]);

  async function save(v) {
    const payload = { name: v.name.trim(), description: v.description?.trim() || "", price: Number(v.price), imageUrl: v.imageUrl?.trim() || "", available: v.available, veg: v.veg === "" ? null : v.veg === "true" };
    try {
      if (editing.id) {
        const updated = await foodService.update(editing.id, payload, v.restaurantId, v.categoryId);
        setData({ ...data, foods: data.foods.map((f) => (f.id === updated.id ? updated : f)) });
        toast.success("Food updated");
      } else {
        const created = await foodService.create(v.restaurantId, v.categoryId, payload);
        setData({ ...data, foods: [...data.foods, created] });
        toast.success("Food added");
      }
      setEditing(null);
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  }

  async function toggleAvailable(food) {
    try {
      const updated = await foodService.update(food.id, { name: food.name, description: food.description || "", price: food.price, imageUrl: food.imageUrl || "", available: !food.available });
      setData({ ...data, foods: data.foods.map((f) => (f.id === updated.id ? updated : f)) });
      toast.success(`${food.name} marked ${updated.available ? "available" : "unavailable"}`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await foodService.remove(deleting.id);
      setData({ ...data, foods: data.foods.filter((f) => f.id !== deleting.id) });
      toast.success("Food deleted");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  if (loading) return <PageLoader label="Loading foods..." />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const canCreate = data.restaurants.length && data.categories.length;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div><h1>Foods</h1><p className="muted">{data.foods.length} items on the menu</p></div>
        <button className="btn btn-primary" disabled={!canCreate} title={canCreate ? "" : "Add a restaurant and a category first"} onClick={() => setEditing({ ...EMPTY })}><Plus size={17} /> Add food</button>
      </div>

      <div className="admin-toolbar">
        <div className="toolbar-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search food or restaurant" /></div>
        <select className="toolbar-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All categories</option>
          {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div className="card table-card">
        {foods.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Food</th><th>Restaurant</th><th>Category</th><th>Price</th><th>Available</th><th></th></tr></thead>
              <tbody>
                {foods.map((f) => (
                  <tr key={f.id}>
                    <td><div className="cell-food"><img src={foodImage(f, 120)} alt="" onError={onImageError(f, 120)} /><div className="cell-stack"><b>{f.name}</b><small className="muted truncate">{f.description}</small></div></div></td>
                    <td>{f.restaurant?.name}</td>
                    <td><span className="cell-inline"><VegMark veg={f.veg} size={13} /> {f.category?.name}</span></td>
                    <td className="nowrap">{formatPrice(f.price)}</td>
                    <td><label className="toggle"><input type="checkbox" checked={!!f.available} onChange={() => toggleAvailable(f)} /><span className="toggle-track" /></label></td>
                    <td className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ ...EMPTY, ...f, description: f.description || "", imageUrl: f.imageUrl || "", veg: f.veg == null ? "" : String(f.veg), restaurantId: String(f.restaurant?.id || ""), categoryId: String(f.category?.id || "") })}><Pencil size={15} /></button>
                      <button className="btn btn-ghost btn-sm text-danger" onClick={() => setDeleting(f)}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No foods found" text={data.foods.length ? "Try a different search." : "Add your first dish to get started."} />}
      </div>

      {editing && (
        <Modal title={editing.id ? "Edit food" : "Add food"} onClose={() => setEditing(null)} wide>
          <FoodForm initial={editing} restaurants={data.restaurants} categories={data.categories} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog title={`Delete ${deleting.name}?`} message="Foods that appear in past orders can't be deleted — mark them unavailable instead." busy={busy} onConfirm={remove} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
