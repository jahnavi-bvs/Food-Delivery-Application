import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import CartBar from "../components/CartBar";

export default function MainLayout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main"><Outlet /></main>
      <CartBar />
      <Footer />
    </div>
  );
}
