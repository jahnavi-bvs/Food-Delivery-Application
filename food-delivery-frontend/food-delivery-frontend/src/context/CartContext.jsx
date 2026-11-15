import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cartService } from "../services";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { cartSubtotal, itemCount } from "../utils/format";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyIds, setBusyIds] = useState({});

  const refresh = useCallback(async () => {
    if (!isAuthenticated) { setItems([]); return []; }
    setLoading(true);
    try {
      const data = (await cartService.get()) || [];
      setItems(data);
      return data;
    } catch (e) {
      if (e.status !== 401) toast.error(e.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, toast]);

  useEffect(() => { refresh(); }, [refresh]);

  const withBusy = async (key, fn) => {
    setBusyIds((b) => ({ ...b, [key]: true }));
    try { return await fn(); } finally { setBusyIds((b) => { const n = { ...b }; delete n[key]; return n; }); }
  };

  const add = useCallback(async (food, quantity = 1) => {
    if (!isAuthenticated) {
      toast.info("Please sign in to add items to your cart.");
      navigate("/login", { state: { from: window.location.pathname } });
      return false;
    }
    return withBusy(`food-${food.id}`, async () => {
      try {
        await cartService.add(food.id, quantity);
        await refresh();
        toast.success(`${food.name} added to cart`);
        return true;
      } catch (e) {
        toast.error(e.message);
        return false;
      }
    });
  }, [isAuthenticated, navigate, refresh, toast]);

  const update = useCallback((item, quantity) => withBusy(`item-${item.id}`, async () => {
    try {
      if (quantity <= 0) {
        await cartService.remove(item.id);
        setItems((list) => list.filter((i) => i.id !== item.id));
        toast.success(`${item.food?.name || "Item"} removed`);
      } else {
        const updated = await cartService.update(item.id, quantity);
        setItems((list) => list.map((i) => (i.id === item.id ? updated : i)));
      }
    } catch (e) {
      toast.error(e.message);
    }
  }), [toast]);

  const remove = useCallback((item) => update(item, 0), [update]);

  const clear = useCallback(async () => {
    try {
      await cartService.clear();
      setItems([]);
      toast.success("Cart cleared");
    } catch (e) {
      toast.error(e.message);
    }
  }, [toast]);

  const byFood = useMemo(() => Object.fromEntries(items.map((i) => [i.food?.id, i])), [items]);

  const value = useMemo(() => ({
    items,
    itemFor: (foodId) => byFood[foodId] || null,
    loading,
    count: itemCount(items),
    subtotal: cartSubtotal(items),
    isBusy: (key) => !!busyIds[key],
    refresh,
    add,
    update,
    remove,
    clear,
    reset: () => setItems([])
  }), [items, byFood, loading, busyIds, refresh, add, update, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
