import { Link } from "react-router-dom";
import Logo from "../components/Logo";
import { HERO_IMAGE } from "../utils/images";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-visual" style={{ backgroundImage: `linear-gradient(160deg, rgba(20,12,8,.25), rgba(20,12,8,.8)), url(${HERO_IMAGE})` }}>
        <Link to="/"><Logo onDark /></Link>
        <div>
          <h2>Good food is just a few taps away.</h2>
          <p>Browse local favourites, pay securely and track every order.</p>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-card">
          <Link to="/" className="auth-logo-mobile"><Logo /></Link>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
