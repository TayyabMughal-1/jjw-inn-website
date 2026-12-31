'use client';

import { useState } from 'react';
import styles from './blog.module.css';

export default function ShareActions({ title }) {
  const [notice, setNotice] = useState('');
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNotice('Link copied');
    } catch {
      setNotice('Copy the page address to share');
    }
    window.setTimeout(() => setNotice(''), 2200);
  }
  async function shareLink() {
    if (navigator.share) {
      try { await navigator.share({ title, url: window.location.href }); } catch { /* User dismissed share sheet. */ }
      return;
    }
    await copyLink();
  }
  return <div className={styles.shareActions}>
    <button type="button" aria-label="Copy article link" title="Copy article link" onClick={copyLink}><span className={styles.materialIcon} aria-hidden="true">link</span></button>
    <button type="button" aria-label="Share article" title="Share article" onClick={shareLink}><span className={styles.materialIcon} aria-hidden="true">share</span></button>
    {notice && <span className={styles.shareNotice} role="status">{notice}</span>}
  </div>;
}
