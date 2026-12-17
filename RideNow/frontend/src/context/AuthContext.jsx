import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('rn_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => {
    const hasToken = Boolean(sessionStorage.getItem('rn_token'));
    const hasUser = Boolean(sessionStorage.getItem('rn_user'));
    return hasToken && !hasUser;
  });

  const refreshUser = async () => {
    const token = sessionStorage.getItem('rn_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data);
      sessionStorage.setItem('rn_user', JSON.stringify(res.data.data));
      return res.data.data;
    } catch (err) {
      if (err.response && [401, 403].includes(err.response.status)) {
        sessionStorage.removeItem('rn_token');
        sessionStorage.removeItem('rn_user');
        setUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, ...userData } = res.data.data;
      sessionStorage.setItem('rn_token', token);
      sessionStorage.setItem('rn_user', JSON.stringify(userData));
      setUser(userData);
      return { success: true, user: userData };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed',
      };
    }
  };

  const register = async (payload) => {
    try {
      const res = await api.post('/auth/register', payload);
      const { token, ...userData } = res.data.data;
      sessionStorage.setItem('rn_token', token);
      sessionStorage.setItem('rn_user', JSON.stringify(userData));
      setUser(userData);
      return { success: true, user: userData };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed',
      };
    }
  };

  const topupWallet = async (amount, method = 'upi') => {
    const res = await api.post('/auth/wallet/topup', { amount, method });
    await refreshUser();
    return res.data;
  };

  const logout = () => {
    sessionStorage.removeItem('rn_token');
    sessionStorage.removeItem('rn_user');
    setUser(null);
  };

  const getHomeRouteForRole = (role) => {
    if (role === 'driver') return '/driver';
    if (role === 'admin') return '/admin';
    return '/customer';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        topupWallet,
        getHomeRouteForRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
