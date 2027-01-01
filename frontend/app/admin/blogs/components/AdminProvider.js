'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AdminContext = createContext(null);
const THEME_KEY = 'jjw-admin-theme';
const OLD_TOKEN_KEYS = ['jjw-blog-admin-token', 'jjw-blog-admin-token-expires'];
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error('useAdmin must be used inside AdminLayout');
  return value;
}

async function call(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  headers.set('X-JJW-Admin', '1');
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const response = await fetch(`/api/admin/${path.replace(/^\//, '')}`, { ...options, headers });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const firstFieldError = Object.values(result.errors || {})[0]?.[0];
    const error = new Error(response.status === 429 ? 'Too many tries. Wait a minute and try again.' : firstFieldError || result.message || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return result;
}

export default function AdminProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [theme, setThemeState] = useState('light');

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') setThemeState(savedTheme);
      // The old shared token is no longer used, so do not leave it in the browser.
      OLD_TOKEN_KEYS.forEach(key => { window.localStorage.removeItem(key); window.sessionStorage.removeItem(key); });
    } catch { /* Storage can be blocked. The panel works without it. */ }

    (async () => {
      try {
        const status = await call('status');
        setSetupRequired(status.data.setup_required);
        if (!status.data.setup_required) setUser((await call('me')).data);
      } catch (err) {
        if (err.status !== 401) setAuthMessage(err.message);
      }
      setReady(true);
    })();
  }, []);

  const setTheme = useCallback(next => {
    setThemeState(next);
    try { window.localStorage.setItem(THEME_KEY, next); } catch { /* Not saved, still applied. */ }
  }, []);
  const toggleTheme = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [setTheme, theme]);

  const signIn = useCallback(async (path, body) => {
    const result = await call(path, { method: 'POST', body: JSON.stringify(body) });
    setAuthMessage('');
    setSetupRequired(false);
    setUser(result.data.user);
  }, []);
  const login = useCallback((email, password) => signIn('login', { email, password }), [signIn]);
  const setup = useCallback(form => signIn('setup', form), [signIn]);

  const logout = useCallback(async () => {
    try { await call('logout', { method: 'POST' }); } catch { /* The cookie is cleared either way. */ }
    setUser(null);
  }, []);

  const request = useCallback(async (path, options) => {
    try { return await call(path, options); }
    catch (err) {
      if (err.status === 401) { setAuthMessage(err.message); setUser(null); }
      throw err;
    }
  }, []);

  const uploadImage = useCallback(async file => {
    if (!IMAGE_TYPES.includes(file.type)) throw new Error(`“${file.name}” is not a JPG, PNG or WebP image.`);
    if (file.size > MAX_IMAGE_BYTES) throw new Error(`“${file.name}” is larger than 8 MB.`);
    const data = new FormData();
    data.append('image', file);
    return (await request('uploads', { method: 'POST', body: data })).data.url;
  }, [request]);

  return <AdminContext.Provider value={{ user, setUser, isAdmin: user?.role === 'admin', ready, setupRequired, login, setup, logout, request, uploadImage, authMessage, theme, setTheme, toggleTheme }}>
    {children}
  </AdminContext.Provider>;
}
