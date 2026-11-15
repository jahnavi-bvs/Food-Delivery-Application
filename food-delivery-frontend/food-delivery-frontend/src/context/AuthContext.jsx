import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services";
import { tokenStore } from "../services/http";

const AuthContext = createContext(null);

function decode(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(escape(atob(payload))));
  } catch {
    return null;
  }
}

// Returns { email, role, exp } for a valid, unexpired token, otherwise null
function readToken(token) {
  if (!token) return null;
  const claims = decode(token);
  if (!claims?.sub || (claims.exp && claims.exp * 1000 <= Date.now())) return null;
  return { email: claims.sub, role: claims.role || "CUSTOMER", exp: claims.exp };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const session = readToken(tokenStore.get());
    if (!session) tokenStore.clear();
    return session;
  });
  const [sessionMessage, setSessionMessage] = useState("");

  const logout = useCallback((message = "") => {
    tokenStore.clear();
    setUser(null);
    setSessionMessage(message);
  }, []);

  const login = useCallback(async (email, password) => {
    const token = String(await authService.login({ email, password })).trim().replace(/^"|"$/g, "");
    const session = readToken(token);
    if (!session) throw new Error("Received an invalid session from the server");
    tokenStore.set(token);
    setSessionMessage("");
    setUser(session);
    return session;
  }, []);

  // Load profile (name, phone) once logged in
  useEffect(() => {
    if (!user || user.name) return;
    let cancelled = false;
    authService.me()
      .then((profile) => { if (!cancelled) setUser((u) => (u ? { ...u, name: profile.name, phone: profile.phone, id: profile.id } : u)); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user]);

  // Server rejected the token (expired / invalid)
  useEffect(() => {
    const onExpired = () => logout("Your session has expired. Please sign in again.");
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, [logout]);

  // Auto sign-out exactly when the JWT expires
  useEffect(() => {
    if (!user?.exp) return;
    const ms = user.exp * 1000 - Date.now();
    const timer = setTimeout(() => logout("Your session has expired. Please sign in again."), Math.max(ms, 0));
    return () => clearTimeout(timer);
  }, [user?.exp, logout]);

  const value = useMemo(() => ({
    user,
    isAuthenticated: !!user,
    isAdmin: user?.role === "ADMIN",
    login,
    logout,
    sessionMessage,
    clearSessionMessage: () => setSessionMessage("")
  }), [user, login, logout, sessionMessage]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
