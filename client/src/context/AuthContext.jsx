import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [riderProfile, setRiderProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setAddresses([]);
      setRiderProfile(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
      setAddresses(data.addresses || []);
      setRiderProfile(data.riderProfile || null);
      const n = await api.get('/engagement/notifications').catch(() => ({ unreadCount: 0 }));
      setUnreadCount(n.unreadCount || 0);
      return data.user;
    } catch {
      setStoredToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password, { rememberMe = true, expectedRole } = {}) => {
    const data = await api.post('/auth/login', { email, password, rememberMe, expectedRole });
    setStoredToken(data.token, rememberMe);
    await refreshProfile();
    return data;
  };

  const register = async (payload) => {
    const data = await api.post('/auth/register', payload);
    setStoredToken(data.token, Boolean(payload.rememberMe));
    await refreshProfile();
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout', {});
    } catch {
      // ignore network error on logout
    }
    setStoredToken(null);
    setUser(null);
    setAddresses([]);
    setRiderProfile(null);
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        addresses,
        riderProfile,
        loading,
        unreadCount,
        setUnreadCount,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
