export function decodeToken(token) {
  try {
    token = String(token).trim().replace(/^"|"$/g, "");
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
}

export function getStoredUser() {
  const token = localStorage.getItem("foodly_token");
  if (!token) return null;
  const payload = decodeToken(token);
  if (!payload) return null;
  return {
    email: payload.sub || payload.email || "",
    role: payload.role || payload.roles?.[0] || "CUSTOMER",
    token
  };
}

export function saveAuth(token) {
  localStorage.setItem("foodly_token", token);
  const user = getStoredUser();
  if (user) localStorage.setItem("foodly_user", JSON.stringify(user));
  return user;
}

export function clearAuth() {
  localStorage.removeItem("foodly_token");
  localStorage.removeItem("foodly_user");
  localStorage.removeItem("foodly_cart");
}