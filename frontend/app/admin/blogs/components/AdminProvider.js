'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AdminContext = createContext(null);
const TOKEN_KEY = 'jjw-blog-admin-token';
const TOKEN_EXPIRY_KEY = `${TOKEN_KEY}-expires`;
const THEME_KEY = 'jjw-admin-theme';
const TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error('useAdmin must be used inside BlogAdminLayout');
  return value;
}

export default function AdminProvider({ children }) {
  const [token, setToken] = useState('');
  const [ready, setReady] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme);

      const persistentToken = window.localStorage.getItem(TOKEN_KEY);
      const legacyToken = window.sessionStorage.getItem(TOKEN_KEY);
      const storedToken = persistentToken || legacyToken || '';
      const expiry = Number(window.localStorage.getItem(TOKEN_EXPIRY_KEY) || 0);

      if (storedToken && (!persistentToken || !expiry || expiry > Date.now())) {
        window.localStorage.setItem(TOKEN_KEY, storedToken);
        window.localStorage.setItem(TOKEN_EXPIRY_KEY, String(expiry || Date.now() + TOKEN_LIFETIME_MS));
        window.sessionStorage.removeItem(TOKEN_KEY);
        setToken(storedToken);
      } else {
        window.localStorage.removeItem(TOKEN_KEY);
        window.localStorage.removeItem(TOKEN_EXPIRY_KEY);
        window.sessionStorage.removeItem(TOKEN_KEY);
      }
    } catch {
      setToken(window.sessionStorage.getItem(TOKEN_KEY) || '');
    }
    setReady(true);
  }, []);

  const logout = useCallback((reason = '') => {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(TOKEN_EXPIRY_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setAuthMessage(reason);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      window.localStorage.setItem(THEME_KEY, next);
      return next;
    });
  }, []);

  const login = useCallback(async (candidate) => {
    const response = await fetch(`${API_BASE}/api/v1/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ token: candidate }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || `Sign in failed (${response.status}).`);
    window.localStorage.setItem(TOKEN_KEY, candidate);
    window.localStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + TOKEN_LIFETIME_MS));
    setAuthMessage('');
    setToken(candidate);
  }, []);

  const request = useCallback(async (path, options = {}) => {
    if (!token) throw new Error('Sign in to continue.');
    const headers = new Headers(options.headers || {});
    headers.set('Accept', 'application/json');
    headers.set('Authorization', `Bearer ${token}`);
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const response = await fetch(`${API_BASE}/api/v1/admin/${path.replace(/^\//, '')}`, { ...options, headers });
    const result = response.status === 204 ? {} : await response.json().catch(() => ({}));
    if (response.status === 401) {
      throw new Error('The saved admin token was rejected. Sign out and enter the current token to continue.');
    }
    if (!response.ok) throw new Error(result.message || `Request failed (${response.status}).`);
    return result;
  }, [token]);

  return <AdminContext.Provider value={{ token, ready, login, logout, request, authMessage, apiBase: API_BASE, theme, toggleTheme }}>
    {children}
  </AdminContext.Provider>;
}
