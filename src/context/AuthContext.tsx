import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAuthToken, type StudentProfile, type User } from '../services/api';

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | null;
  loading: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  register: (payload: Record<string, any>) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.data?.token) setAuthToken(res.data.token);
      setUser(res.data.user || null);
      setProfile(res.data.profile || null);
    } catch {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string, rememberMe: boolean) => {
    const res = await api.post('/auth/login', { email, password, rememberMe });
    setAuthToken(res.data.token);
    setUser(res.data.user);
    setProfile(res.data.profile);
  };

  const register = async (payload: Record<string, any>) => {
    const res = await api.post('/auth/register', payload);
    setAuthToken(res.data.token);
    setUser(res.data.user);
    setProfile(res.data.profile);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
