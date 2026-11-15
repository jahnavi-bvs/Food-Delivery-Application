import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useAsync } from "../../hooks/useAsync";
import { useToast } from "../../context/ToastContext";
import { ConfirmDialog, EmptyState, ErrorState, Modal, PageLoader, Spinner } from "../../components/ui";

/**
 * Generic list + create/edit/delete screen for simple entities (categories, restaurants).
 * fields: [{ name, label, type?: "text"|"textarea"|"tel", required?, pattern?, patternMessage?, wide? }]
 */
export default function EntityAdmin({ title, singular, service, fields, columns, deleteHint }) {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync(() => service.all(), [service]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const items = data || [];

  async function save(values) {
    try {
      if (editing.id) {
        const updated = await service.update(editing.id, values);
        setData(items.map((i) => (i.id === updated.id ? updated : i)));
        toast.success(`${singular} updated`);
      } else {
        const created = await service.create(values);
        setData([...items, created]);
        toast.success(`${singular} added`);
      }
      setEditing(null);
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  }

  async function toggleActive(item) {
    const payload = toPayload(fields, item);
    try {
      const updated = await service.update(item.id, { ...payload, active: !item.active });
      setData(items.map((i) => (i.id === updated.id ? updated : i)));
      toast.success(`${updated.name} is now ${updated.active ? "active" : "inactive"}`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await service.remove(deleting.id);
      setData(items.filter((i) => i.id !== deleting.id));
      toast.success(`${singular} deleted`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  if (loading) return <PageLoader label={`Loading ${title.toLowerCase()}...`} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div><h1>{title}</h1><p className="muted">{items.length} total · {items.filter((i) => i.active).length} active</p></div>
        <button className="btn btn-primary" onClick={() => setEditing({ active: true })}><Plus size={17} /> Add {singular.toLowerCase()}</button>
      </div>

      <div className="card table-card">
        {items.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Active</th><th></th></tr></thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    {columns.map((c) => <td key={c.key} className={c.muted ? "muted" : ""}>{c.render ? c.render(item) : item[c.key] || "—"}</td>)}
                    <td><label className="toggle"><input type="checkbox" checked={!!item.active} onChange={() => toggleActive(item)} /><span className="toggle-track" /></label></td>
                    <td className="row-actions">
                      <button className="btn btn-ghost btn-sm" aria-label="Edit" onClick={() => setEditing(item)}><Pencil size={15} /></button>
                      <button className="btn btn-ghost btn-sm text-danger" aria-label="Delete" onClick={() => setDeleting(item)}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title={`No ${title.toLowerCase()} yet`} text={`Add your first ${singular.toLowerCase()}.`} />}
      </div>

      {editing && (
        <Modal title={editing.id ? `Edit ${singular.toLowerCase()}` : `Add ${singular.toLowerCase()}`} onClose={() => setEditing(null)}>
          <EntityForm fields={fields} initial={editing} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog title={`Delete ${deleting.name}?`} message={deleteHint} busy={busy} onConfirm={remove} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}

function EntityForm({ fields, initial, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => ({
    ...Object.fromEntries(fields.map((f) => [f.name, initial[f.name] ?? ""])),
    active: initial.active ?? true
  }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const err = {};
    fields.forEach((f) => {
      const v = String(values[f.name] || "").trim();
      if (f.required && !v) err[f.name] = `${f.label} is required`;
      else if (v && f.pattern && !f.pattern.test(v)) err[f.name] = f.patternMessage;
    });
    setErrors(err);
    if (Object.keys(err).length) return;
    setSaving(true);
    try {
      const payload = toPayload(fields, values);
      await onSubmit({ ...payload, active: values.active });
    } catch (e2) {
      if (e2.errors) setErrors(e2.errors);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="form-grid">
        {fields.map((f) => (
          <label key={f.name} className={`field ${f.wide ? "span-2" : ""} ${errors[f.name] ? "has-error" : ""}`}>
            <span>{f.label}</span>
            {f.type === "textarea"
              ? <textarea rows={3} value={values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
              : <input type={f.type || "text"} placeholder={f.placeholder} value={values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />}
            {errors[f.name] && <small className="field-error">{errors[f.name]}</small>}
          </label>
        ))}
        <label className="toggle field-toggle span-2">
          <input type="checkbox" checked={values.active} onChange={(e) => setValues({ ...values, active: e.target.checked })} />
          <span className="toggle-track" /> Active (visible to customers)
        </label>
      </div>
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={saving}>Cancel</button>
        <button className="btn btn-primary" disabled={saving}>{saving ? <Spinner size={16} light /> : "Save"}</button>
      </div>
    </form>
  );
}

// Builds the request body: trims text, sends number fields as numbers (or null when empty)
function toPayload(fields, source) {
  return Object.fromEntries(fields.map((f) => {
    const raw = source[f.name];
    if (f.type === "number") return [f.name, raw === "" || raw === null || raw === undefined ? null : Number(raw)];
    return [f.name, String(raw ?? "").trim()];
  }));
}
