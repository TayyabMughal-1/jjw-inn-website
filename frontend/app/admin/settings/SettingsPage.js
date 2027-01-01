'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../blogs/components/AdminShell';
import { useAdmin } from '../blogs/components/AdminProvider';
import { Field } from '../components/FormDialog';

const emptyPassword = { current_password: '', password: '', password_confirmation: '' };

export default function SettingsPage() {
  const { user, setUser, isAdmin, request, theme, setTheme } = useAdmin();
  const [name, setName] = useState('');
  const [password, setPassword] = useState(emptyPassword);
  const [google, setGoogle] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) setName(user.name); }, [user]);
  useEffect(() => { if (isAdmin) request('google-status').then(result => setGoogle(result.data)).catch(() => {}); }, [isAdmin, request]);

  // Each section shows its own result under its button.
  async function run(section, action) {
    setBusy(true); setMessage(null);
    try { setMessage({ section, text: await action() }); }
    catch (err) { setMessage({ section, text: err.message, failed: true }); }
    finally { setBusy(false); }
  }
  const note = section => message?.section === section && <p className={message.failed ? 'admin-error' : 'admin-success'} role={message.failed ? 'alert' : 'status'}>{message.text}</p>;
  const saveName = () => run('profile', async () => { setUser((await request('me', { method: 'PATCH', body: JSON.stringify({ name }) })).data); return 'Profile saved.'; });
  const savePassword = () => run('password', async () => { const result = await request('me/password', { method: 'PUT', body: JSON.stringify(password) }); setPassword(emptyPassword); return result.message; });
  const signOutOthers = () => run('devices', async () => { const { data } = await request('me/logout-others', { method: 'POST' }); return `${data.signed_out} other ${data.signed_out === 1 ? 'device was' : 'devices were'} signed out.`; });
  const passwordField = (id, label, autoComplete, help) => <Field id={id} label={label} help={help}><input id={id} type="password" required autoComplete={autoComplete} value={password[id]} onChange={event => setPassword(current => ({ ...current, [id]: event.target.value }))} /></Field>;

  return <AdminShell title="Settings"><main className="admin-content">
    <div className="admin-page-intro"><div><h2>Settings</h2><p>Your account, how the panel looks, and the Google connection</p></div></div>
    <div className="admin-settings-grid">
      <section className="admin-panel"><h2>Appearance</h2><p className="admin-index-note">Saved in this browser.</p><div className="admin-filter-tabs admin-theme-choice" role="group" aria-label="Theme">{[['light', 'Light'], ['dark', 'Dark']].map(([value, label]) => <button key={value} type="button" aria-pressed={theme === value} className={theme === value ? 'selected' : ''} onClick={() => setTheme(value)}>{label}</button>)}</div></section>
      <form className="admin-panel" onSubmit={event => { event.preventDefault(); saveName(); }}><h2>Profile</h2>
        <Field id="profile-name" label="Name"><input id="profile-name" required maxLength={120} value={name} onChange={event => setName(event.target.value)} /></Field>
        <Field id="profile-email" label="Email" help={`Role: ${user?.role_label || ''}. An admin can change your email or role in Users.`}><input id="profile-email" value={user?.email || ''} disabled readOnly /></Field>
        <button className="admin-primary" disabled={busy}>Save profile</button>{note('profile')}</form>
      <form className="admin-panel" onSubmit={event => { event.preventDefault(); savePassword(); }}><h2>Password</h2>
        {passwordField('current_password', 'Current password', 'current-password')}
        {passwordField('password', 'New password', 'new-password', 'At least 10 characters, with letters and numbers.')}
        {passwordField('password_confirmation', 'Repeat new password', 'new-password')}
        <button className="admin-primary" disabled={busy}>Change password</button>{note('password')}</form>
      <section className="admin-panel"><h2>Signed-in devices</h2><p className="admin-index-note">Use this if you signed in on a shared or lost device. This device stays signed in.</p><button type="button" className="admin-primary" disabled={busy} onClick={signOutOthers}>Sign out other devices</button>{note('devices')}</section>
      {isAdmin && google && <section className="admin-panel admin-settings-wide"><h2>Google Search Console</h2>
        <p><span className={`admin-status ${google.connected ? 'published' : 'draft'}`}>{google.connected ? 'Key file found' : 'Not connected'}</span></p>
        {google.connected ? <p className="admin-index-note">The index check asks Google about <b>{google.property}</b> as <b>{google.service_account}</b>. That address must be a user of the property in Search Console.</p> : <ol className="admin-steps">
          <li>In <a href="https://console.cloud.google.com/apis/library/searchconsole.googleapis.com" target="_blank" rel="noopener noreferrer">Google Cloud</a>, turn on the “Google Search Console API”.</li>
          <li>Create a <a href="https://console.cloud.google.com/iam-admin/serviceaccounts" target="_blank" rel="noopener noreferrer">service account</a> and download a JSON key for it.</li>
          <li>Save the file on the server as <code>backend/api/storage/app/private/google-service-account.json</code>. Never put it in Git.</li>
          <li>In <a href="https://search.google.com/search-console/users" target="_blank" rel="noopener noreferrer">Search Console</a>, add the service account’s email as a user of <b>{google.property}</b>.</li>
        </ol>}</section>}
    </div>
  </main></AdminShell>;
}
