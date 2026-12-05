import { Link } from "react-router-dom";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Logo onDark />
          <p>
            Fresh meals from the restaurants you love, delivered to your door.
          </p>
        </div>

        <div>
          <h4>Explore</h4>
          <Link to="/">Home</Link>
          <Link to="/menu">Menu</Link>
          <Link to="/cart">Cart</Link>
        </div>

        <div>
          <h4>Account</h4>
          <Link to="/orders">My orders</Link>
          <Link to="/account/addresses">Saved addresses</Link>
          <Link to="/account">Profile</Link>
        </div>

        <div>
          <h4>Secure payments</h4>
          <p>
            Payments are processed by Razorpay and verified on our servers
            before your order is confirmed.
          </p>
        </div>
      </div>

      <div className="container footer-bottom">
        © {new Date().getFullYear()} Foodify.{" "}
        <a
          href="https://github.com/jahnavi-bvs/Food-Delivery-Application"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "inherit", textDecoration: "underline" }}
        >
          GitHub
        </a>
      </div>
    </footer>
  );
}
