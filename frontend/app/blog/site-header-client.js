'use client';

import { useEffect, useRef } from 'react';

const ORDER = ['suites', 'explore', 'guides'];
const PAD = 20;

// Same menu behaviour as public/assets/site.js, with listeners that are removed on
// unmount because blog pages navigate without a full page load.
function setupHeader(root) {
  const controller = new AbortController();
  const { signal } = controller;
  const on = (target, type, handler, options) => target.addEventListener(type, handler, { signal, ...options });
  const header = root.querySelector('#header');
  const nav = root.querySelector('#nav');
  const dropdown = root.querySelector('#dd');
  const panels = {};
  const triggers = {};
  let current = null;
  let closeTimer;
  ORDER.forEach(id => {
    panels[id] = dropdown.querySelector(`[data-panel="${id}"]`);
    triggers[id] = nav.querySelector(`[data-menu="${id}"]`);
  });

  function place(id) {
    const panel = panels[id];
    const trigger = triggers[id].getBoundingClientRect();
    const bar = header.getBoundingClientRect();
    const width = panel.offsetWidth;
    let x = Math.min(Math.max(trigger.left - PAD, bar.left + 12), bar.right - width - 12);
    x -= (dropdown.offsetParent || header).getBoundingClientRect().left;
    dropdown.style.setProperty('--x', `${x}px`);
    dropdown.style.setProperty('--w', `${width}px`);
    dropdown.style.setProperty('--h', `${panel.offsetHeight}px`);
  }

  function open(id) {
    clearTimeout(closeTimer);
    if (id === current) return;
    const next = panels[id];
    if (!current) {
      dropdown.classList.add('instant', 'snap');
      ORDER.forEach(key => { panels[key].classList.add('snap'); panels[key].removeAttribute('data-state'); });
      place(id);
      void dropdown.offsetWidth;
      dropdown.classList.remove('snap');
      ORDER.forEach(key => panels[key].classList.remove('snap'));
      dropdown.classList.add('open');
      requestAnimationFrame(() => dropdown.classList.remove('instant'));
    } else {
      const forward = ORDER.indexOf(id) > ORDER.indexOf(current);
      panels[current].setAttribute('data-state', forward ? 'exit-left' : 'exit-right');
      next.classList.add('snap');
      next.setAttribute('data-state', forward ? 'exit-right' : 'exit-left');
      void next.offsetWidth;
      next.classList.remove('snap');
      place(id);
    }
    next.setAttribute('data-state', 'active');
    ORDER.forEach(key => triggers[key].setAttribute('aria-expanded', String(key === id)));
    current = id;
  }

  function close() {
    clearTimeout(closeTimer);
    dropdown.classList.remove('open');
    if (current) panels[current].removeAttribute('data-state');
    ORDER.forEach(key => triggers[key].setAttribute('aria-expanded', 'false'));
    current = null;
  }

  function scheduleClose(delay = 140) {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(close, delay);
  }

  ORDER.forEach(id => {
    on(triggers[id], 'pointerenter', event => { if (event.pointerType === 'mouse') open(id); });
    on(triggers[id], 'click', () => { if (current === id) close(); else open(id); });
  });
  nav.querySelectorAll('.hn-plain').forEach(link => on(link, 'pointerenter', event => { if (event.pointerType === 'mouse') scheduleClose(60); }));
  on(nav, 'pointerenter', () => clearTimeout(closeTimer));
  on(nav, 'pointerleave', event => { if (event.pointerType === 'mouse') scheduleClose(); });
  on(nav, 'focusout', event => { if (!nav.contains(event.relatedTarget)) scheduleClose(0); });
  on(document, 'pointerdown', event => { if (current && !nav.contains(event.target)) close(); });
  on(window, 'resize', () => { if (current) place(current); });
  dropdown.querySelectorAll('a').forEach(link => on(link, 'click', close));

  const items = dropdown.querySelectorAll('.d-item');
  const photos = dropdown.querySelectorAll('.d-media img');
  items.forEach(item => {
    const show = () => {
      items.forEach(other => other.classList.toggle('is-active', other === item));
      photos.forEach((photo, index) => photo.classList.toggle('is-active', String(index) === item.dataset.img));
    };
    on(item, 'pointerenter', show);
    on(item, 'focus', show);
  });

  const menuButton = header.querySelector('.hn-menu');
  const sheet = root.querySelector('#sheet');
  const setSheet = isOpen => {
    sheet.classList.toggle('open', isOpen);
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  };
  on(menuButton, 'click', () => setSheet(!sheet.classList.contains('open')));
  sheet.querySelectorAll('a').forEach(link => on(link, 'click', () => setSheet(false)));
  on(document, 'keydown', event => {
    if (event.key !== 'Escape') return;
    if (current) { const trigger = triggers[current]; close(); trigger.focus(); }
    if (sheet.classList.contains('open')) { setSheet(false); menuButton.focus(); }
  });

  const updateBorder = () => header.classList.toggle('scrolled', window.scrollY > 8);
  on(window, 'scroll', updateBorder, { passive: true });
  updateBorder();

  return () => { clearTimeout(closeTimer); controller.abort(); };
}

export default function SiteHeaderClient({ html }) {
  const root = useRef(null);
  useEffect(() => setupHeader(root.current), [html]);
  // display:contents lets the header stay sticky for the whole page, not just this wrapper.
  return <div ref={root} style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;
}
