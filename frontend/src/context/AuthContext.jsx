import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  // Load user profile on mount or when token changes
  useEffect(() => {
    let active = true;
    const fetchUser = async () => {
      if (token) {
        setLoading(true);
        try {
          const res = await api.get('/auth/me');
          if (!active) return;
          setUser(res.data);
          localStorage.setItem('user', JSON.stringify(res.data));
        } catch (err) {
          if (!active) return;
          if (err.response?.status === 401) {
            logout();
          } else {
            console.warn('[PharmaPulse Auth] Background profile sync delayed, preserving cached session.');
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

  // Synchronize auth state across multiple browser tabs
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'token') {
        const nextToken = e.newValue || null;
        setToken(nextToken);
        if (!nextToken) {
          setUser(null);
        }
      } else if (e.key === 'user') {
        try {
          setUser(e.newValue ? JSON.parse(e.newValue) : null);
        } catch {
          setUser(null);
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const login = async (email, password, portal = null) => {
    const payload = portal ? { email, password, portal } : { email, password };
    const res = await api.post('/auth/login', payload);
    const { access_token } = res.data;
    localStorage.setItem('token', access_token);

    try {
      // Fetch authoritative user details from backend
      const userRes = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${access_token}` }
      });
      setToken(access_token);
      setUser(userRes.data);
      localStorage.setItem('user', JSON.stringify(userRes.data));
      return userRes.data;
    } catch (err) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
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
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
      localStorage.setItem('user', JSON.stringify(res.data));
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

