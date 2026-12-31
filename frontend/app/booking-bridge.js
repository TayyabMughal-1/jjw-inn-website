'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './booking-bridge.module.css';

const rooms = {
  can: { id: '302518701113536', name: 'The Cannonborough Suite', sleeps: '2', type: 'Suite' },
  ell: { id: '302518772265152', name: 'The Elliotborough Apartment', sleeps: '4', type: 'Apartment' },
  home: { id: '302518838354048', name: '14 Sires Home', sleeps: '2', type: 'Home' }
};

// /home-2 keeps the previous widget. Every other page opens /booking-widget.html.
const PREVIOUS_WIDGET_PATH = '/home-2';

export default function BookingBridge() {
  const usesPreviousWidget = usePathname() === PREVIOUS_WIDGET_PATH;
  const [widgetUrl, setWidgetUrl] = useState(null);
  const [ready, setReady] = useState(false);
  const frame = useRef(null);
  const opener = useRef(null);

  useEffect(() => {
    const openBooking = stayKey => {
      const room = rooms[stayKey] || null;
      if (usesPreviousWidget) {
        window.jjwwinnOpenBooking?.(room?.id ?? null, room?.name ?? null, room?.sleeps ?? null, room?.type ?? null);
        return;
      }
      opener.current = document.activeElement;
      setReady(false);
      setWidgetUrl(`/booking-widget.html${room ? `?accommodation_types=${room.id}` : ''}`);
    };

    const handleClick = event => {
      const target = event.target instanceof Element ? event.target.closest('[data-book]') : null;
      if (!target) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      openBooking(target.getAttribute('data-book'));
    };

    // Capture before the legacy site.js booking drawer's bubbling handler so
    // each booking button opens only the Cloudbeds-backed widget.
    document.addEventListener('click', handleClick, true);
    window.jjwBook = openBooking;
    return () => {
      document.removeEventListener('click', handleClick, true);
      delete window.jjwBook;
    };
  }, [usesPreviousWidget]);

  useEffect(() => {
    if (!widgetUrl) return undefined;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    const handleMessage = event => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data === 'cb-ready') {
        setReady(true);
        frame.current.focus();
      }
      if (event.data === 'cb-close') setWidgetUrl(null);
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      root.style.overflow = previousOverflow;
      opener.current?.focus?.({ preventScroll: true });
    };
  }, [widgetUrl]);

  if (!widgetUrl) return null;
  return <div className={styles.overlay}>
    {!ready && <div className={styles.loading}>
      <span className={styles.spinner} role="status" aria-label="Loading booking calendar" />
      <button type="button" className={styles.close} aria-label="Close" onClick={() => setWidgetUrl(null)}>&times;</button>
    </div>}
    <iframe ref={frame} src={widgetUrl} title="Check availability" allow="payment *" className={ready ? styles.frame : styles.frameHidden} />
  </div>;
}
