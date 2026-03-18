import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('vaultpeer_token'));

  const loadUser = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const userData = await authAPI.getMe();
      setUser(userData);
    } catch {
      localStorage.removeItem('vaultpeer_token');
      localStorage.removeItem('vaultpeer_user');
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const response = await authAPI.login({ email, password });
    localStorage.setItem('vaultpeer_token', response.access_token);
    localStorage.setItem('vaultpeer_user', JSON.stringify(response.user));
    setToken(response.access_token);
    setUser(response.user);
    return response;
  };

  const register = async (data) => {
    const response = await authAPI.register(data);
    localStorage.setItem('vaultpeer_token', response.access_token);
    localStorage.setItem('vaultpeer_user', JSON.stringify(response.user));
    setToken(response.access_token);
    setUser(response.user);
    return response;
  };

  const logout = () => {
    localStorage.removeItem('vaultpeer_token');
    localStorage.removeItem('vaultpeer_user');
    setToken(null);
    setUser(null);
  };

  const isProvider = user?.role === 'provider' || user?.role === 'both';
  const isClient = user?.role === 'client' || user?.role === 'both';

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      register,
      logout,
      isProvider,
      isClient,
      isAuthenticated: !!user
    }}>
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
