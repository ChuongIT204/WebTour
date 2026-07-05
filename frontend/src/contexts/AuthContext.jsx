import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api/authApi";
import { isAdmin, ROUTES, STORAGE_KEYS } from "../utils/constants";

const AuthContext = createContext(null);
const ACCOUNT_LOCKED_MESSAGE =
  "Tài khoản đã bị khóa, vui lòng liên hệ quản trị viên";

function readStoredUser() {
  const rawUser = localStorage.getItem(STORAGE_KEYS.user);

  if (!rawUser) return null;

  try {
    return JSON.parse(rawUser);
  } catch {
    localStorage.removeItem(STORAGE_KEYS.user);
    return null;
  }
}

function normalizeAuthData(response) {
  const candidates = [
    response?.data,
    response,
    response?.data?.data,
    response?.result,
  ].filter(Boolean);

  for (const candidate of candidates) {
    const token = candidate.token || candidate.accessToken || candidate.jwt;
    const user = candidate.user || candidate.nguoi_dung || candidate.account;

    if (token && user) {
      return { token, user };
    }
  }

  return null;
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.token));
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(false);
  const guestSessionPromiseRef = useRef(null);

  const saveAuth = useCallback((authData) => {
    const normalized = normalizeAuthData(authData);
    const nextToken = normalized?.token;
    const nextUser = normalized?.user;

    if (!nextToken || !nextUser) {
      throw new Error("Dữ liệu đăng nhập không hợp lệ");
    }

    localStorage.setItem(STORAGE_KEYS.token, nextToken);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(nextUser));

    setToken(nextToken);
    setUser(nextUser);

    return nextUser;
  }, []);

  const login = useCallback(
    async (payload) => {
      setLoading(true);

      try {
        const response = await authApi.login(payload);
        return saveAuth(response);
      } catch (error) {
        if (error.code === "ACCOUNT_LOCKED") {
          throw new Error(ACCOUNT_LOCKED_MESSAGE);
        }

        throw error;
      } finally {
        setLoading(false);
      }
    },
    [saveAuth]
  );

  const register = useCallback(async (payload) => {
    setLoading(true);

    try {
      const response = await authApi.register(payload);
      return response?.data || response;
    } finally {
      setLoading(false);
    }
  }, []);

  const continueAsGuest = useCallback(async () => {
    if (token && user) return user;
    if (guestSessionPromiseRef.current) return guestSessionPromiseRef.current;

    setLoading(true);
    const request = authApi.createGuestSession().then(saveAuth);
    guestSessionPromiseRef.current = request;

    try {
      return await request;
    } finally {
      guestSessionPromiseRef.current = null;
      setLoading(false);
    }
  }, [saveAuth, token, user]);

  const logout = useCallback((redirectTo = ROUTES.login) => {
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.user);
    setToken(null);
    setUser(null);

    if (redirectTo) {
      navigate(redirectTo, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    function handleForcedLogout(event) {
      logout(event?.detail?.redirect === false ? null : ROUTES.login);
    }

    window.addEventListener("auth:logout", handleForcedLogout);
    return () => window.removeEventListener("auth:logout", handleForcedLogout);
  }, [logout]);

  const value = useMemo(
    () => ({
      token,
      user,
      hasSession: Boolean(token && user),
      isGuest: Boolean(token && user?.la_khach_vang_lai),
      isAuthenticated: Boolean(token && user && !user?.la_khach_vang_lai),
      isAdmin: isAdmin(user),
      loading,
      login,
      register,
      continueAsGuest,
      logout,
      getHomePathByRole: (nextUser = user) =>
        isAdmin(nextUser) ? ROUTES.adminDashboard : ROUTES.home,
    }),
    [continueAsGuest, loading, login, logout, register, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth phải được dùng bên trong AuthProvider");
  }

  return context;
}
