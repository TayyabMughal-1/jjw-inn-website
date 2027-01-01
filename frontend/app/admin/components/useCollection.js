'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAdmin } from '../blogs/components/AdminProvider';

// Loads, saves and deletes one kind of record, and holds the state of its pop-up form.
export default function useCollection(path, enabled = true) {
  const { user, request } = useAdmin();
  const active = Boolean(user?.id) && enabled;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!active) return;
    setLoading(true);
    try { setItems((await request(path)).data || []); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [active, path, request]);
  useEffect(() => { load(); }, [load]);

  const open = value => { setError(''); setNotice(''); setForm(value); };
  const close = useCallback(() => { setError(''); setForm(null); }, []);
  const change = (name, value) => setForm(current => ({ ...current, [name]: value }));

  async function send(record, message) {
    await request(record.id ? `${path}/${record.id}` : path, { method: record.id ? 'PATCH' : 'POST', body: JSON.stringify(record) });
    setNotice(message);
    await load();
  }
  async function save(message) {
    setSaving(true); setError('');
    try { await send(form, message); setForm(null); }
    catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  async function update(record, message) {
    setError(''); setNotice('');
    try { await send(record, message); } catch (err) { setError(err.message); }
  }
  async function remove(record, question, message) {
    if (!window.confirm(question)) return;
    setError(''); setNotice('');
    try { await request(`${path}/${record.id}`, { method: 'DELETE' }); setNotice(message); await load(); }
    catch (err) { setError(err.message); }
  }

  return { items, loading, error, setError, notice, form, saving, open, close, change, save, update, remove };
}
