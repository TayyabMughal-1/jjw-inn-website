import './blogs/admin.css';
import './blogs/admin-theme.css';
import AdminProvider from './blogs/components/AdminProvider';

export default function AdminLayout({ children }) {
  return <AdminProvider>{children}</AdminProvider>;
}
