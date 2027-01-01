'use client';

import { useEffect } from 'react';

// The pop-up form shared by the Users, Authors and Reviews screens.
export default function FormDialog({ title, error, saving, submitLabel, onClose, onSubmit, children }) {
  useEffect(() => {
    const close = event => { if (event.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose, saving]);

  return <div className="admin-preview-overlay" role="presentation">
    <form className="admin-category-dialog admin-form-dialog" role="dialog" aria-modal="true" aria-labelledby="form-dialog-title" onSubmit={event => { event.preventDefault(); onSubmit(); }}>
      <div className="admin-preview-dialog-head"><h2 id="form-dialog-title">{title}</h2><button type="button" onClick={onClose} aria-label="Close" disabled={saving}>×</button></div>
      {children}
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-category-dialog-actions"><button type="button" onClick={onClose} disabled={saving}>Cancel</button><button className="admin-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : submitLabel}</button></div>
    </form>
  </div>;
}

export function Field({ id, label, help, children }) {
  return <div className="admin-field"><label htmlFor={id}>{label}</label>{children}{help && <span className="admin-field-help">{help}</span>}</div>;
}
