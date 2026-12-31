import Link from 'next/link';
import styles from './blog.module.css';
import SiteHeader from './site-header';

const stayLinks = [
  ['Check availability', '/accommodations'],
  ['The Cannonborough Suite', '/cannonborough-suite'],
  ['The Elliotborough Apartment', '/elliotborough-apartment'],
  ['Accommodations', '/accommodations'],
  ['Sister properties', '/sister-properties']
];

export function BlogFooter() {
  return <footer className={styles.footer}>
    <div className={styles.footerGrid}>
      <div className={styles.footerAbout}>
        <Link href="/" className={styles.footerBrand}><span>JJW</span><b>Jonathan Jasper Wright<br /><i>Inn</i></b></Link>
        <p><span className={styles.materialIcon} aria-hidden="true">location_on</span> &nbsp;149 Line Street<br />&nbsp;&nbsp;&nbsp;&nbsp;Charleston, SC 29403</p>
        <p>A restored inn in the heart of Cannonborough-Elliotborough, downtown Charleston.</p>
      </div>
      <div><h2>Stay</h2><ul>{stayLinks.map(([label, href]) => <li key={label}><Link href={href} data-book={label === 'Check availability' ? '' : undefined}>{label}</Link></li>)}</ul></div>
      <div><h2>The inn</h2><ul><li><Link href="/about">About</Link></li><li><Link href="/blog">Blog</Link></li><li><Link href="/policies">Policies and FAQ</Link></li><li><Link href="/contact">Contact</Link></li><li><a href="https://www.instagram.com/jjw.inn/">Instagram</a></li></ul></div>
      <div><h2>Get in touch</h2><ul><li><a href="tel:+17043122444"><span className={styles.materialIcon} aria-hidden="true">call</span> &nbsp;704-312-2444</a></li><li><a href="mailto:stay@jjwinn.com"><span className={styles.materialIcon} aria-hidden="true">mail</span> &nbsp;stay@jjwinn.com</a></li><li><Link href="/contact"><span className={styles.materialIcon} aria-hidden="true">chat_bubble_outline</span> &nbsp;Tell us what you think</Link></li></ul></div>
    </div>
    <div className={styles.footerBottom}><span>© {new Date().getFullYear()} Jonathan Jasper Wright Inn · Charleston, SC</span><span>City of Charleston Permit No. OP2026-07326</span></div>
  </footer>;
}

export function BlogShell({ children }) {
  return <><SiteHeader /><div className={styles.shell}>{children}<BlogFooter /></div></>;
}
