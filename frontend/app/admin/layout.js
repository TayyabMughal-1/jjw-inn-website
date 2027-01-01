import './blogs/admin.css';
import './blogs/admin-theme.css';
import './blogs/portal.css';
import '../blog/blog-blocks.css';
import AdminProvider from './blogs/components/AdminProvider';

export default function AdminLayout({ children }) {
  return <AdminProvider>{children}</AdminProvider>;
}
