import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { authService } from "../services";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Spinner } from "../components/ui";
import AuthShell from "./AuthShell";

// Same rules as the backend RegisterRequest
function validate(f) {
  const e = {};
  if (!f.name.trim()) e.name = "Name is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Please enter a valid email address";
  if (f.phone.trim() && !/^[0-9+ -]{7,15}$/.test(f.phone.trim())) e.phone = "Please enter a valid phone number";
  if (f.password.length < 6) e.password = "Password must be at least 6 characters";
  if (f.confirm !== f.password) e.confirm = "Passwords do not match";
  return e;
}

export default function Register() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setLoading(true);
    try {
      await authService.register({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password });
      await login(form.email.trim(), form.password);
      toast.success("Account created — welcome to Foodify!");
      navigate(location.state?.from || "/", { replace: true });
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const field = (key, label, props = {}) => (
    <label className={`field ${errors[key] ? "has-error" : ""}`}>
      <span>{label}</span>
      <input value={form[key]} onChange={set(key)} {...props} />
      {errors[key] && <small className="field-error">{errors[key]}</small>}
    </label>
  );

  return (
    <AuthShell title="Create your account" subtitle="Join Foodify and get your favourite food delivered.">
      {error && <div className="alert alert-error"><AlertCircle size={17} /> {error}</div>}
      <form onSubmit={submit} className="form-stack" noValidate>
        {field("name", "Full name", { autoComplete: "name", placeholder: "Your name" })}
        {field("email", "Email", { type: "email", autoComplete: "email", placeholder: "you@example.com" })}
        {field("phone", "Phone (optional)", { type: "tel", autoComplete: "tel", placeholder: "10-digit mobile number" })}
        <label className={`field ${errors.password ? "has-error" : ""}`}>
          <span>Password</span>
          <div className="input-affix">
            <input type={show ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={set("password")} placeholder="At least 6 characters" />
            <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {errors.password && <small className="field-error">{errors.password}</small>}
        </label>
        {field("confirm", "Confirm password", { type: show ? "text" : "password", autoComplete: "new-password", placeholder: "Re-enter password" })}
        <button className="btn btn-primary btn-lg btn-block" disabled={loading}>{loading ? <Spinner size={18} light /> : "Create account"}</button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login" state={location.state}>Sign in</Link></p>
    </AuthShell>
  );
}
