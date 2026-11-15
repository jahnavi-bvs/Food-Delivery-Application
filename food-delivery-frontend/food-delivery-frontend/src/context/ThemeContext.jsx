import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// Theme preference: "light" | "dark" | "system" (follows the OS setting)
const STORAGE_KEY = "foodify_theme";
const ThemeContext = createContext(null);
const media = typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)") : null;

const readPreference = () => {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
};

const resolve = (pref) => (pref === "system" ? (media?.matches ? "dark" : "light") : pref);

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(readPreference);
  const [resolved, setResolved] = useState(() => resolve(readPreference()));

  // Apply to <html data-theme="..."> so every stylesheet can react
  useEffect(() => {
    const next = resolve(preference);
    setResolved(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#14100e" : "#e2521f");
  }, [preference]);

  // In "system" mode, follow OS changes live
  useEffect(() => {
    if (preference !== "system" || !media) return;
    const onChange = () => {
      const next = resolve("system");
      setResolved(next);
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference]);

  const setPreference = useCallback((pref) => {
    localStorage.setItem(STORAGE_KEY, pref);
    setPreferenceState(pref);
  }, []);

  const value = useMemo(() => ({ preference, theme: resolved, setPreference }), [preference, resolved, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
