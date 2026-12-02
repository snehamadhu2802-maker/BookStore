import { useCallback, useState } from "react";
import { AuthContext } from "./useAuth";

const readStoredAuth = () => {
  try {
    const token = sessionStorage.getItem("token") || "";
    const rawUser = sessionStorage.getItem("user");
    const user = rawUser ? JSON.parse(rawUser) : null;
    if (!token || !user) return { token: "", user: null };
    return { token, user };
  } catch {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    return { token: "", user: null };
  }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  const login = useCallback((token, user) => {
    if (token) sessionStorage.setItem("token", token);
    if (user) sessionStorage.setItem("user", JSON.stringify(user));
    setAuth({ token: token || "", user: user || null });
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setAuth((prev) => {
      const nextUser =
        typeof updatedUser === "function"
          ? updatedUser(prev.user)
          : { ...(prev.user || {}), ...updatedUser };
      if (nextUser) {
        sessionStorage.setItem("user", JSON.stringify(nextUser));
      }
      return { ...prev, user: nextUser };
    });
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    setAuth({ token: "", user: null });
  }, []);

  const value = {
    token: auth.token,
    user: auth.user,
    isAuthenticated: Boolean(auth.token && auth.user),
    isAdmin: auth.user?.role === "admin",
    login,
    updateUser,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
