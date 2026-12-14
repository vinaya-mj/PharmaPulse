import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import api from '../api/client';
import i18n from '../i18n/i18n';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      // Ensure legacy persistent localStorage sessions are cleared on app start
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      const saved = sessionStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => sessionStorage.getItem('token') || null);
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem('token') && !sessionStorage.getItem('user')));
  const skipNextFetchRef = useRef(false);

  const applyUserLanguage = (u) => {
    if (!u?.id) return;
    try {
      const userLang = localStorage.getItem(`pharmapulse_lang_${u.id}`);
      if (userLang && userLang !== i18n.language) {
        i18n.changeLanguage(userLang);
        localStorage.setItem('pharmapulse_lang', userLang);
      }
    } catch {
      // Ignore storage errors
    }
  };

  // Load user profile on mount or when token changes (skipping redundant fetch right after /auth/login)
  useEffect(() => {
    let active = true;
    const fetchUser = async () => {
      if (skipNextFetchRef.current) {
        skipNextFetchRef.current = false;
        if (active) setLoading(false);
        return;
      }
      if (token) {
        if (!user) setLoading(true);
        try {
          const res = await api.get('/auth/me');
          if (!active) return;
          setUser(res.data);
          sessionStorage.setItem('user', JSON.stringify(res.data));
          applyUserLanguage(res.data);
        } catch (err) {
          if (!active) return;
          if (err.response?.status === 401) {
            logout();
          } else {
            console.warn('[PharmaPulse Auth] Background profile sync delayed, preserving active session.');
          }
        }
      } else {
        setUser(null);
      }
      if (active) setLoading(false);
    };
    fetchUser();
    return () => {
      active = false;
    };
  }, [token]);

  const login = async (email, password, portal = null) => {
    const payload = portal ? { email, password, portal } : { email, password };
    const res = await api.post('/auth/login', payload);
    const { access_token, user: returnedUser } = res.data;
    sessionStorage.setItem('token', access_token);

    try {
      // Use authoritative user object returned by /auth/login directly (eliminates 2nd /auth/me round-trip)
      const resolvedUser =
        returnedUser ||
        (
          await api.get('/auth/me', {
            headers: { Authorization: `Bearer ${access_token}` },
          })
        ).data;
      skipNextFetchRef.current = true;
      setToken(access_token);
      setUser(resolvedUser);
      sessionStorage.setItem('user', JSON.stringify(resolvedUser));
      applyUserLanguage(resolvedUser);
      return resolvedUser;
    } catch (err) {
      skipNextFetchRef.current = false;
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      setToken(null);
      setUser(null);
      throw err;
    }
  };

  const registerCustomer = async (data) => {
    const res = await api.post('/auth/register/customer', data);
    return res.data;
  };

  const registerPharmacy = async (data) => {
    const res = await api.post('/auth/register/pharmacy', data);
    return res.data;
  };

  const logout = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
      sessionStorage.setItem('user', JSON.stringify(res.data));
    } catch (err) {
      console.error('Failed to refresh user:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        registerCustomer,
        registerPharmacy,
        logout,
        refreshUser,
        isAuthenticated: !!token && !!user,
        role: user?.role || null,
        isVerifiedPharmacy: user?.role === 'pharmacy_owner' && user?.pharmacy?.status === 'verified',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

