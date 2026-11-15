import { useEffect, useRef, useState } from "react";
import { Sun, Moon, Monitor, Check } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor }
];

// Icon button in the header that opens a Light / Dark / System menu
export default function ThemeToggle() {
  const { preference, theme, setPreference } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, []);

  const Icon = theme === "dark" ? Moon : Sun;

  return (
    <div className="theme-toggle" ref={ref}>
      <button className="icon-btn" aria-label={`Theme: ${preference}. Change theme`} aria-expanded={open} title="Change theme" onClick={() => setOpen(!open)}>
        <Icon size={19} />
      </button>
      {open && (
        <div className="dropdown theme-menu" role="menu">
          <div className="dropdown-head"><b>Appearance</b></div>
          {THEME_OPTIONS.map(({ value, label, icon: OptIcon }) => (
            <button key={value} role="menuitemradio" aria-checked={preference === value} onClick={() => { setPreference(value); setOpen(false); }}>
              <OptIcon size={16} /> {label}
              {preference === value && <Check size={16} className="theme-check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Segmented control used on the Account page
export function ThemeSegmented() {
  const { preference, setPreference } = useTheme();
  return (
    <div className="segmented" role="radiogroup" aria-label="Theme">
      {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
        <button key={value} role="radio" aria-checked={preference === value} className={preference === value ? "active" : ""} onClick={() => setPreference(value)}>
          <Icon size={16} /> {label}
        </button>
      ))}
    </div>
  );
}
