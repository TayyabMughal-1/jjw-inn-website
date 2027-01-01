'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import ContinueStay from './continue-stay';
import styles from './booking-bridge.module.css';

const rooms = {
  can: { id: '302518701113536', name: 'The Cannonborough Suite', sleeps: '2', type: 'Suite' },
  ell: { id: '302518772265152', name: 'The Elliotborough Apartment', sleeps: '4', type: 'Apartment' },
  home: { id: '302518838354048', name: '14 Sires Home', sleeps: '2', type: 'Home' }
};

// Cloudbeds room type IDs for the new widget (JJW Inn: 149 B = 302518962929792, 149 C = 302519012315264,
// 149 D = 302519068885184). Empty = the button opens all rooms. The IDs above belong to 14 Sires.
const roomTypeIds = { can: '', ell: '' };

// Comparison pages: /home-2 opens the design before this one, /home-4 the wide version of the new design,
// /home-3 the first widget (public/js). Every other page opens /booking-widget.html.
const COMPARISON_WIDGETS = { '/home-2': '/booking-widget-classic.html', '/home-4': '/booking-widget-wide.html' };
const FIRST_WIDGET_PATH = '/home-3';

// The site's booking buttons use data-book="" (all rooms), "can" or "ell". The other names also open the widget.
const OPENERS = '[data-book], #openBook, .open-book, .header-cta, .footer-cta-btn';

// The search is kept in the page URL, so a reload or a shared link opens the same results.
const SEARCH_KEYS = ['currency', 'checkin', 'checkout', 'adults', 'kids', 'accommodation_types', 'promo', 'rate_plan', 'allotment_block_code', 'pc', '_r'];

function pageUrl(widgetSearch = '') {
  const url = new URL(window.location.href);
  SEARCH_KEYS.forEach(key => url.searchParams.delete(key));
  const search = new URLSearchParams(widgetSearch);
  if (search.has('checkin') && search.has('checkout')) {
    SEARCH_KEYS.forEach(key => { if (key !== '_r' && search.get(key)) url.searchParams.set(key, search.get(key)); });
  }
  return url;
}

function showInUrl(widgetSearch) {
  const url = pageUrl(widgetSearch);
  if (url.href !== window.location.href) window.history.replaceState(null, '', url);
}

export default function BookingBridge() {
  const pathname = usePathname();
  const usesPreviousWidget = pathname === FIRST_WIDGET_PATH;
  const widgetPage = COMPARISON_WIDGETS[pathname] || '/booking-widget.html';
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
      setWidgetUrl(`${widgetPage}${roomTypeIds[stayKey] ? `?accommodation_types=${roomTypeIds[stayKey]}` : ''}`);
    };

    const handleClick = event => {
      const target = event.target instanceof Element ? event.target.closest(OPENERS) : null;
      if (!target) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      openBooking(target.getAttribute('data-book'));
    };

    // Capture before the legacy site.js booking drawer's bubbling handler so
    // each booking button opens only the Cloudbeds-backed widget.
    document.addEventListener('click', handleClick, true);
    window.jjwBook = openBooking;

    // /?checkin=…&checkout=…&adults=… goes straight to the results.
    const search = new URLSearchParams(window.location.search);
    if (!usesPreviousWidget && search.has('checkin') && search.has('checkout')) {
      setReady(false);
      setWidgetUrl(`${widgetPage}?${search}`);
    }
    return () => {
      document.removeEventListener('click', handleClick, true);
      delete window.jjwBook;
    };
  }, [usesPreviousWidget, widgetPage]);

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
      if (event.data?.type === 'cb-url') showInUrl(event.data.search);
      if (event.data === 'cb-close') {
        showInUrl('');
        setWidgetUrl(null);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      root.style.overflow = previousOverflow;
      opener.current?.focus?.({ preventScroll: true });
    };
  }, [widgetUrl]);

  if (!widgetUrl) {
    // Not on the comparison pages (their designs have no such button) and not in the blog admin
    if (widgetPage !== '/booking-widget.html' || usesPreviousWidget || pathname.startsWith('/admin')) return null;
    return <ContinueStay onContinue={search => {
      opener.current = null;
      setReady(false);
      setWidgetUrl(`${widgetPage}${search}`);
    }} />;
  }
  return <div className={styles.overlay}>
    {!ready && <div className={styles.loading}>
      <span className={styles.spinner} role="status" aria-label="Loading booking calendar" />
      <button type="button" className={styles.close} aria-label="Close" onClick={() => { showInUrl(''); setWidgetUrl(null); }}>&times;</button>
    </div>}
    <iframe ref={frame} src={widgetUrl} title="Check availability" allow="payment *" className={ready ? styles.frame : styles.frameHidden} />
  </div>;
}
