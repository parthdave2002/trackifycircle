import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { setToken } from '../api';
import { disconnectSocket } from '../services/socket';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setTok] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem('session');
      if (raw) {
        const s = JSON.parse(raw);
        setToken(s.token); setTok(s.token); setUser(s.user);
      }
      setLoading(false);
    })();
  }, []);

  const login = async (name, pin) => {
    const s = await api.post('/auth/login', { name, pin });
    setToken(s.token); setTok(s.token); setUser(s.user);
    await AsyncStorage.multiSet([['session', JSON.stringify(s)], ['token', s.token]]);
  };

  const logout = async () => {
    disconnectSocket();
    await AsyncStorage.multiRemove(['session', 'token']);
    setToken(null); setTok(null); setUser(null);
  };

  return <Ctx.Provider value={{ user, token, loading, login, logout }}>{children}</Ctx.Provider>;
}