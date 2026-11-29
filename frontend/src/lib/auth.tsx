'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, tokenStore, type User } from './api';
import { useI18n } from './i18n';

type Ctx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: Record<string, unknown>) => Promise<User>;
  logout: () => void;
  /** Store a fresh session returned by reset / change password. */
  applySession: (res: { token: string; user: User }) => User;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<Ctx | null>(null);

export const homeFor = (u: User) => (u.role === 'ADMIN' ? '/admin' : u.role === 'EMPLOYER' ? '/employer' : '/dashboard');

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { setLang } = useI18n();

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await api<User>('/auth/me'));
    } catch {
      tokenStore.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleAuth = (res: { token: string; user: User }) => {
    tokenStore.set(res.token);
    setUser(res.user);
    if (res.user.language) setLang(res.user.language);
    refresh();
    return res.user;
  };

  const login = async (email: string, password: string) =>
    handleAuth(await api('/auth/login', { method: 'POST', json: { email, password } }));

  const register = async (data: Record<string, unknown>) =>
    handleAuth(await api('/auth/register', { method: 'POST', json: data }));

  const logout = () => {
    tokenStore.clear();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout, refresh, applySession: handleAuth }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** Redirects to /login unless the user has one of the given roles. */
export function useRequireRole(...roles: User['role'][]) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const allowed = !!user && roles.includes(user.role);
  useEffect(() => {
    if (!loading && !allowed) {
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    }
  }, [loading, allowed, router]);
  return { user, ready: !loading && allowed };
}
