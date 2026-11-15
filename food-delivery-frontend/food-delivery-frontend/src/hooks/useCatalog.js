import { useEffect, useMemo, useState } from "react";
import { categoryService, restaurantService, reviewService } from "../services";

// Categories, restaurants and rating summaries shared by browsing pages
export function useCatalog() {
  const [categories, setCategories] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([categoryService.all(), restaurantService.all(), reviewService.summary().catch(() => [])])
      .then(([c, r, s]) => {
        if (cancelled) return;
        setCategories(c || []);
        setRestaurants(r || []);
        setSummaries(s || []);
      })
      .catch((e) => !cancelled && setError(e))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  const ratingByFood = useMemo(() => Object.fromEntries(summaries.map((s) => [s.foodId, s])), [summaries]);

  return {
    categories,
    activeCategories: categories.filter((c) => c.active),
    restaurants,
    activeRestaurants: restaurants.filter((r) => r.active),
    ratingByFood,
    loading,
    error
  };
}
