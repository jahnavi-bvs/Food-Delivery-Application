import { useCallback, useEffect, useMemo, useState } from "react";
import { categoryService, foodService, restaurantService, reviewService } from "../services";

// Loads the whole public catalogue once and derives per-restaurant stats from real data
// (ratings come from customer reviews; nothing is invented).
export function useStorefront() {
  const [state, setState] = useState({ foods: [], categories: [], restaurants: [], summaries: [], loading: true, error: null });

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.all([foodService.all(), categoryService.all(), restaurantService.all(), reviewService.summary().catch(() => [])])
      .then(([foods, categories, restaurants, summaries]) =>
        setState({ foods: foods || [], categories: categories || [], restaurants: restaurants || [], summaries: summaries || [], loading: false, error: null }))
      .catch((error) => setState((s) => ({ ...s, loading: false, error })));
  }, []);

  useEffect(load, [load]);

  const derived = useMemo(() => {
    const ratingByFood = Object.fromEntries(state.summaries.map((s) => [s.foodId, s]));
    const statsByRestaurant = {};

    state.foods.forEach((f) => {
      const id = f.restaurant?.id;
      if (!id) return;
      const s = (statsByRestaurant[id] ||= { dishes: 0, available: 0, ratingSum: 0, reviewCount: 0, minPrice: Infinity, allVeg: true, categories: new Set() });
      s.dishes++;
      if (f.available) { s.available++; s.minPrice = Math.min(s.minPrice, Number(f.price)); }
      if (f.veg !== true) s.allVeg = false;
      if (f.category?.name) s.categories.add(f.category.name);
      const r = ratingByFood[f.id];
      if (r) { s.ratingSum += r.averageRating * r.reviewCount; s.reviewCount += r.reviewCount; }
    });

    Object.values(statsByRestaurant).forEach((s) => {
      s.rating = s.reviewCount ? s.ratingSum / s.reviewCount : null;
      if (s.minPrice === Infinity) s.minPrice = null;
    });

    const activeCategories = state.categories.filter((c) => c.active);
    const activeRestaurants = state.restaurants.filter((r) => r.active);
    const categoryIdsWithFood = new Set(state.foods.filter((f) => f.available).map((f) => f.category?.id));

    return {
      ratingByFood,
      statsByRestaurant,
      activeCategories: activeCategories.filter((c) => categoryIdsWithFood.has(c.id)),
      activeRestaurants,
      availableFoods: state.foods.filter((f) => f.available && f.restaurant?.active !== false)
    };
  }, [state.foods, state.categories, state.restaurants, state.summaries]);

  return { ...state, ...derived, reload: load };
}
