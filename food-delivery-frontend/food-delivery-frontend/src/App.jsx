import { Route, Routes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import AdminLayout from "./layouts/AdminLayout";
import { AdminRoute, GuestRoute, ProtectedRoute } from "./components/RouteGuards";

import Home from "./pages/Home";
import Menu from "./pages/Menu";
import FoodDetails from "./pages/FoodDetails";
import Restaurant from "./pages/Restaurant";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Payment from "./pages/Payment";
import PaymentResult from "./pages/PaymentResult";
import Orders from "./pages/Orders";
import OrderDetails from "./pages/OrderDetails";
import Account from "./pages/Account";
import Addresses from "./pages/Addresses";
import NotFound from "./pages/NotFound";

import Dashboard from "./pages/admin/Dashboard";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminFoods from "./pages/admin/AdminFoods";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminRestaurants from "./pages/admin/AdminRestaurants";

const protect = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />

      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/food/:id" element={<FoodDetails />} />
        <Route path="/restaurant/:id" element={<Restaurant />} />

        <Route path="/cart" element={protect(<Cart />)} />
        <Route path="/checkout" element={protect(<Checkout />)} />
        <Route path="/payment/:orderId" element={protect(<Payment />)} />
        <Route path="/payment/:orderId/success" element={protect(<PaymentResult />)} />
        <Route path="/payment/:orderId/failed" element={protect(<PaymentResult />)} />
        <Route path="/orders" element={protect(<Orders />)} />
        <Route path="/orders/:id" element={protect(<OrderDetails />)} />
        <Route path="/account" element={protect(<Account />)} />
        <Route path="/account/addresses" element={protect(<Addresses />)} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="foods" element={<AdminFoods />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="restaurants" element={<AdminRestaurants />} />
      </Route>
    </Routes>
  );
}
