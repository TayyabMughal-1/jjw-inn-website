'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAdmin } from './AdminProvider';

export default function SignIn() {
  const { setupRequired, login, setup, authMessage, theme, toggleTheme } = useAdmin();
  const [form, setForm] = useState({ setup_key: '', name: '', email: '', password: '', password_confirmation: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const field = (name, label, props) => <div className="admin-login-field"><label htmlFor={`login-${name}`}>{label}</label><input id={`login-${name}`} value={form[name]} onChange={event => setForm(current => ({ ...current, [name]: event.target.value }))} required {...props} /></div>;

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try { await (setupRequired ? setup(form) : login(form.email, form.password)); }
    catch (err) { setError(err.message || 'Could not sign in.'); setBusy(false); }
  }

  return <main className="admin-login-wrap" data-admin-theme={theme}>
    <form className="admin-login" onSubmit={submit}>
      <button type="button" className="admin-login-theme" onClick={toggleTheme}><span className="material-symbols-outlined" aria-hidden="true">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>{theme === 'dark' ? 'Light mode' : 'Night mode'}</button>
      <div className="admin-mark">JJW</div>
      <span className="admin-pill">Admin Panel</span>
      <h1>{setupRequired ? 'Create the admin account' : 'Sign in to the blog studio'}</h1>
      <p>{setupRequired ? 'This is needed once. The setup key is the BLOG_ADMIN_TOKEN value in backend/api/.env.' : 'Use the email and password of your account.'}</p>
      {setupRequired && field('setup_key', 'Setup key', { type: 'password', autoComplete: 'off' })}
      {setupRequired && field('name', 'Your name', { autoComplete: 'name', maxLength: 120 })}
      {field('email', 'Email', { type: 'email', autoComplete: 'username' })}
      {field('password', 'Password', { type: 'password', autoComplete: setupRequired ? 'new-password' : 'current-password' })}
      {setupRequired && field('password_confirmation', 'Repeat password', { type: 'password', autoComplete: 'new-password' })}
      {setupRequired && <p>At least 10 characters, with letters and numbers.</p>}
      {(error || authMessage) && <p className="admin-error" role="alert">{error || authMessage}</p>}
      <button className="admin-primary admin-login-btn" type="submit" disabled={busy}>{busy ? 'Please wait…' : setupRequired ? 'Create admin account' : 'Sign in'}</button>
      <Link href="/" className="admin-back-site">Back to the website</Link>
    </form>
  </main>;
}
