import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Spinner } from "../components/ui";
import AuthShell from "./AuthShell";

export default function Login() {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: location.state?.email || "", password: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.email.trim() || !form.password) { setError("Please enter your email and password."); return; }
    setLoading(true);
    try {
      const session = await login(form.email.trim(), form.password);
      clearSessionMessage();
      toast.success("Welcome back!");
      navigate(location.state?.from || (session.role === "ADMIN" ? "/admin" : "/"), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to order your favourites.">
      {sessionMessage && <div className="alert alert-info"><AlertCircle size={17} /> {sessionMessage}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={17} /> {error}</div>}
      <form onSubmit={submit} className="form-stack" noValidate>
        <label className="field">
          <span>Email</span>
          <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
        </label>
        <label className="field">
          <span>Password</span>
          <div className="input-affix">
            <input type={show ? "text" : "password"} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password" />
            <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
        </label>
        <button className="btn btn-primary btn-lg btn-block" disabled={loading}>{loading ? <Spinner size={18} light /> : "Sign in"}</button>
      </form>
      <p className="auth-switch">New to Foodify? <Link to="/register" state={location.state}>Create an account</Link></p>
    </AuthShell>
  );
}
