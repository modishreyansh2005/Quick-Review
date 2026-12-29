import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [activeBusinessId, setActiveBusinessId] = useState(() => localStorage.getItem('qr_active_biz_id') || null);
  const [loading, setLoading] = useState(true);
  const [aiMode, setAiMode] = useState('MOCK_FALLBACK');

  const activeBusiness = businesses.find((b) => b.id === activeBusinessId) || businesses[0] || null;

  const refreshBusinesses = useCallback(async () => {
    const list = await api.listBusinesses();
    setBusinesses(list);
    if (list.length > 0) {
      setActiveBusinessId((prev) => {
        const exists = list.some((b) => b.id === prev);
        const nextId = exists ? prev : list[0].id;
        localStorage.setItem('qr_active_biz_id', nextId);
        return nextId;
      });
    } else {
      setActiveBusinessId(null);
      localStorage.removeItem('qr_active_biz_id');
    }
    return list;
  }, []);

  const bootstrap = useCallback(async () => {
    const token = getToken();
    try {
      const h = await api.health();
      if (h?.aiProviderMode) setAiMode(h.aiProviderMode);
    } catch {
      // Backend might still be warming up
    }
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const profile = await api.me();
      setUser(profile);
      await refreshBusinesses();
    } catch {
      setToken(null);
      setUser(null);
      setBusinesses([]);
    } finally {
      setLoading(false);
    }
  }, [refreshBusinesses]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const login = async (credentials) => {
    const res = await api.login(credentials);
    setToken(res.token);
    setUser(res.user);
    const list = await refreshBusinesses();
    return { ...res, businesses: list };
  };

  const register = async (payload) => {
    const res = await api.register(payload);
    setToken(res.token);
    setUser(res.user);
    setBusinesses([]);
    setActiveBusinessId(null);
    return res;
  };

  const connectGoogleBusiness = async (payload) => {
    const res = await api.connectGoogleBusiness(payload);
    setToken(res.token);
    setUser(res.user);
    const list = await refreshBusinesses();
    return { ...res, businesses: list };
  };

  const loginWithToken = async (token) => {
    setToken(token);
    const profile = await api.me();
    setUser(profile);
    const list = await refreshBusinesses();
    return { user: profile, businesses: list };
  };

  const logout = () => {
    setToken(null);
    localStorage.removeItem('qr_active_biz_id');
    setUser(null);
    setBusinesses([]);
    setActiveBusinessId(null);
  };

  const selectBusiness = (id) => {
    setActiveBusinessId(id);
    localStorage.setItem('qr_active_biz_id', id);
  };

  const updateUser = (profile) => setUser(profile);

  return (
    <AuthContext.Provider
      value={{
        user,
        businesses,
        activeBusiness,
        activeBusinessId: activeBusiness?.id || null,
        loading,
        aiMode,
        isAuthenticated: Boolean(user),
        login,
        register,
        connectGoogleBusiness,
        loginWithToken,
        logout,
        refreshBusinesses,
        selectBusiness,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
