'use client';

import { useCallback, useEffect, useState } from 'react';
import styles from './continue-stay.module.css';

// "Continue Stay" button: shows when a guest picked dates in the booking widget and closed it.
// public/booking-widget.html saves the stay (last script, "Continue Stay") under the same names.
const KEY = 'jjw-continue-stay';
const FLAG = 'jjw-continue-now';
const KEEP_MS = 7 * 86400000;
const PROPERTY_CODE = 'p9RL8W';

function readStay() {
  try {
    const stay = JSON.parse(localStorage.getItem(KEY));
    if (!stay) return null;
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    if (Date.now() - stay.at < KEEP_MS && stay.checkin > today && stay.search[0] === '?') return stay;
    localStorage.removeItem(KEY);
  } catch { /* storage is blocked or damaged: no button */ }
  return null;
}

// Removes the unfinished booking that Cloudbeds itself keeps in this tab
function clearCloudbedsBooking() {
  try {
    Object.keys(sessionStorage).filter(key => /^\d+$/.test(key)).forEach(key => {
      const state = JSON.parse(sessionStorage.getItem(key));
      if (String(state?.routerPathname).split('/').includes(PROPERTY_CODE)) sessionStorage.removeItem(key);
    });
  } catch { /* nothing to clear */ }
}

const day = date => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export default function ContinueStay({ onContinue }) {
  const [stay, setStay] = useState(null);
  const refresh = useCallback(() => setStay(readStay()), []);

  useEffect(() => {
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [refresh]);

  if (!stay) return null;

  const resume = () => {
    const current = readStay();
    if (!current) { setStay(null); return; }
    try { sessionStorage.setItem(FLAG, '1'); } catch { /* opens the room list instead of the guest form */ }
    onContinue(current.search);
  };
  const dismiss = () => {
    clearCloudbedsBooking();
    try { localStorage.removeItem(KEY); } catch { /* already gone */ }
    setStay(null);
  };

  return <div className={styles.box} role="region" aria-label="Your unfinished booking" data-continue-stay="">
    <button type="button" className={styles.go} onClick={resume}>
      <b>Continue Stay</b>
      <span>Your booking is not complete yet</span>
      <span>{stay.name ? `${stay.name}, ` : ''}{day(stay.checkin)} to {day(stay.checkout)}</span>
    </button>
    <button type="button" className={styles.remove} aria-label="Remove this unfinished booking" onClick={dismiss}>&times;</button>
  </div>;
}
