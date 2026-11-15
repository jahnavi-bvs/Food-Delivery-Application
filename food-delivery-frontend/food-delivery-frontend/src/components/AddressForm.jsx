import { useState } from "react";
import { Spinner } from "./ui";

const EMPTY = { houseNumber: "", street: "", landmark: "", city: "", state: "", pincode: "" };

const FIELDS = [
  { name: "houseNumber", label: "House / Flat no.", placeholder: "e.g. 12B, Sunrise Apartments", required: true },
  { name: "street", label: "Street / Area", placeholder: "e.g. MG Road, Anna Nagar", required: true, wide: true },
  { name: "landmark", label: "Landmark (optional)", placeholder: "e.g. Near City Park" },
  { name: "city", label: "City", placeholder: "City", required: true },
  { name: "state", label: "State", placeholder: "State", required: true },
  { name: "pincode", label: "Pincode", placeholder: "6-digit pincode", required: true, inputMode: "numeric", maxLength: 6 }
];

// Mirrors backend AddressRequest validation so errors show before submitting
function validate(values) {
  const errors = {};
  FIELDS.forEach((f) => { if (f.required && !values[f.name]?.trim()) errors[f.name] = `${f.label} is required`; });
  if (values.pincode && !/^\d{6}$/.test(values.pincode.trim())) errors.pincode = "Pincode must be 6 digits";
  return errors;
}

export default function AddressForm({ initial, onSubmit, onCancel, submitLabel = "Save address" }) {
  const [values, setValues] = useState({ ...EMPTY, ...Object.fromEntries(Object.entries(initial || {}).map(([k, v]) => [k, v ?? ""])) });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const payload = Object.fromEntries(FIELDS.map((f) => [f.name, values[f.name].trim()]));
      await onSubmit(payload);
    } catch (err) {
      if (err.errors) setErrors(err.errors);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="address-form" onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        {FIELDS.map((f) => (
          <label key={f.name} className={`field ${f.wide ? "span-2" : ""} ${errors[f.name] ? "has-error" : ""}`}>
            <span>{f.label}</span>
            <input
              name={f.name}
              value={values[f.name]}
              placeholder={f.placeholder}
              inputMode={f.inputMode}
              maxLength={f.maxLength}
              onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
            />
            {errors[f.name] && <small className="field-error">{errors[f.name]}</small>}
          </label>
        ))}
      </div>
      <div className="form-actions">
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={saving}>Cancel</button>}
        <button className="btn btn-primary" disabled={saving}>{saving ? <Spinner size={16} light /> : submitLabel}</button>
      </div>
    </form>
  );
}
