'use client';

import { useEffect, useRef } from 'react';
import { connectContactForm } from '../lib/contact-form';
import { pageMarkup } from '../lib/page-markup';

export default function HtmlPage({ html }) {
  const root = useRef(null);
  useEffect(() => {
    const script = document.createElement('script');
    script.src = '/assets/site.js';
    script.async = false;
    document.body.appendChild(script);
    const disconnect = connectContactForm(root.current);
    return () => {
      script.remove();
      disconnect?.();
    };
  }, []);
  return <div ref={root} dangerouslySetInnerHTML={{ __html: pageMarkup(html) }} />;
}
