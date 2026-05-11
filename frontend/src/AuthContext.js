// Student: Dalen Ha
// Class: CPSC 491-12, Spring 2026
// File: AuthContext.js
import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { api, setAuthToken, getAuthToken, loadConfig } from './api/client';

const AuthContext = createContext(null);

// Provides auth state and actions to the entire app
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [healthInfo, setHealthInfo] = useState(null);

  useEffect(() => {
    (async () => {
      await loadConfig();
      const token = await getAuthToken();
      try {
        const health = await api.health();
        setHealthInfo(health);
      } catch {}
      if (token) {
        // We don't have a /me endpoint but token presence is enough for now
        setUser({ token });
      }
      setLoading(false);
    })();
  }, []);

  // Log in with email and password
  const signIn = useCallback(async (email, password) => {
    const data = await api.login(email, password);
    await setAuthToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  // Create a new account and store the token
  const signUp = useCallback(async (email, password, name) => {
    const data = await api.signup(email, password, name);
    await setAuthToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  // Log in as the shared demo user
  const demoLogin = useCallback(async () => {
    const data = await api.demoLogin();
    await setAuthToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  // Clear token and reset user state
  const signOut = useCallback(async () => {
    await setAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, demoLogin, healthInfo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
