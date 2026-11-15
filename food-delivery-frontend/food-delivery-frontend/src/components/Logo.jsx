// Foodify brand logo. Both variants are rendered; CSS shows the right one for the active theme.
// onDark: always use the light-lettering version (for dark surfaces like the footer / admin sidebar).
export default function Logo({ onDark = false, size = "md" }) {
  return (
    <span className={`logo logo-${size} ${onDark ? "logo-on-dark" : ""}`}>
      <img className="logo-img logo-img-light" src="/brand/foodify-logo.png" alt="Foodify" width="128" height="98" />
      <img className="logo-img logo-img-dark" src="/brand/foodify-logo-dark.png" alt="Foodify" width="128" height="98" />
    </span>
  );
}
