'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAdmin } from './AdminProvider';
import SignIn from './SignIn';

const links = [
  ['/admin', 'dashboard', 'Overview'],
  ['/admin/blogs', 'article', 'Blog Posts'],
  ['/admin/categories', 'label', 'Categories'],
  ['/admin/authors', 'badge', 'Authors'],
  ['/admin/reviews', 'reviews', 'Reviews']
];

export default function AdminShell({ children, title = 'Blog Posts', editor = false }) {
  const pathname = usePathname();
  const { ready, user, isAdmin, logout, theme, toggleTheme } = useAdmin();

  if (!ready) return <main className="admin-loading" data-admin-theme={theme} aria-live="polite">Loading admin…</main>;
  if (!user) return <SignIn />;

  const navLink = ([href, icon, label]) => {
    const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
    return <Link key={href} href={href} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}><span className="material-symbols-outlined" aria-hidden="true">{icon}</span>{label}</Link>;
  };

  return <div className={editor ? 'admin-frame admin-editor-frame' : 'admin-frame admin-list-frame'} data-admin-theme={theme}>
    {!editor && <aside className="admin-sidebar">
      <div className="admin-brand">
        <span className="admin-mark">JJW</span><b>JJW Inn</b>
        <span className="admin-pill">Admin Panel</span>
      </div>
      <nav aria-label="Admin navigation" className="admin-nav">
        {links.map(navLink)}
        {isAdmin && navLink(['/admin/users', 'group', 'Users'])}
        <span className="admin-nav-disabled" title="Not wired yet"><span className="material-symbols-outlined" aria-hidden="true">photo_library</span>Media Library <em>Soon</em></span>
        {navLink(['/admin/settings', 'settings', 'Settings'])}
      </nav>
      <div className="admin-sidebar-foot"><div className="admin-whoami"><b>{user.name}</b><small>{user.role_label}</small></div><Link href="/">View Live Website <span className="material-symbols-outlined">north_east</span></Link></div>
    </aside>}
    <div className="admin-main">
      {!editor && <header className="admin-topbar"><div><span className="admin-top-eyebrow">JJW Inn · Admin Studio</span><h1>{title}</h1></div><div className="admin-topbar-actions"><button type="button" className="admin-theme-toggle" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to night mode'}><span className="material-symbols-outlined" aria-hidden="true">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span><span>{theme === 'dark' ? 'Light mode' : 'Night mode'}</span></button><button type="button" className="admin-signout" onClick={() => logout()}><span className="material-symbols-outlined" aria-hidden="true">logout</span>Sign out</button></div></header>}
      {children}
    </div>
  </div>;
}

