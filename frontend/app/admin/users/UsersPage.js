'use client';

import AdminShell from '../blogs/components/AdminShell';
import { useAdmin } from '../blogs/components/AdminProvider';
import FormDialog, { Field } from '../components/FormDialog';
import useCollection from '../components/useCollection';

const ROLES = [
  ['admin', 'Admin', 'Full access: delete anything and manage users.'],
  ['lead', 'Lead', 'Create, upload, update and publish. Cannot delete.'],
  ['sales', 'Sales', 'Create, upload, update and publish. Cannot delete.'],
  ['content_writer', 'Content Writer', 'Create, upload, update and publish. Cannot delete.']
];
const blank = { name: '', email: '', role: 'content_writer', is_active: true, password: '' };
const date = value => value ? new Date(value).toLocaleString() : 'Never';

export default function UsersPage() {
  const { user, isAdmin } = useAdmin();
  const users = useCollection('users', isAdmin);
  const { form } = users;
  const self = form?.id === user?.id;

  return <AdminShell title="Users"><main className="admin-content">
    {!isAdmin ? <p className="admin-error">Only an admin can manage users.</p> : <>
      <div className="admin-page-intro"><div><h2>Users</h2><p>Create an account for each person and choose what they can do</p></div><button className="admin-primary" type="button" onClick={() => users.open(blank)}><span className="material-symbols-outlined" aria-hidden="true">person_add</span>Add User</button></div>
      {users.notice && <p className="admin-success" role="status">{users.notice}</p>}
      {users.error && !form && <p className="admin-error" role="alert">{users.error}</p>}
      <section className="admin-table-card"><div className="admin-table-scroll"><table className="admin-post-table"><thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Last sign-in</th><th>Actions</th></tr></thead>
        <tbody>{users.loading ? <tr><td colSpan="5" className="admin-empty">Loading users…</td></tr> : users.items.map(item => <tr key={item.id}>
          <td className="admin-post-cell"><b>{item.name}{item.id === user.id ? ' (you)' : ''}</b><small>{item.email}</small></td>
          <td><span className="admin-category-pill">{item.role_label}</span></td>
          <td><span className={`admin-status ${item.is_active ? 'published' : 'draft'}`}>{item.is_active ? 'Active' : 'Turned off'}</span></td>
          <td className="admin-date">{date(item.last_login_at)}</td>
          <td><div className="admin-text-actions"><button type="button" onClick={() => users.open({ ...blank, id: item.id, name: item.name, email: item.email, role: item.role, is_active: item.is_active })}>Edit</button>{item.id !== user.id && <button type="button" className="danger" onClick={() => users.remove(item, `Delete the account of ${item.name}? Their posts stay.`, `${item.name} was deleted.`)}>Delete</button>}</div></td>
        </tr>)}</tbody></table></div></section>
    </>}
  </main>
  {form && <FormDialog title={form.id ? 'Edit user' : 'Add user'} error={users.error} saving={users.saving} submitLabel={form.id ? 'Save user' : 'Create account'} onClose={users.close} onSubmit={() => users.save(`${form.name} was saved.`)}>
    <Field id="user-name" label="Name"><input id="user-name" autoFocus required maxLength={120} value={form.name} onChange={event => users.change('name', event.target.value)} /></Field>
    <Field id="user-email" label="Email"><input id="user-email" type="email" required maxLength={190} autoComplete="off" value={form.email} onChange={event => users.change('email', event.target.value)} /></Field>
    <Field id="user-role" label="Role" help={ROLES.find(([value]) => value === form.role)?.[2]}><select id="user-role" value={form.role} disabled={self} onChange={event => users.change('role', event.target.value)}>{ROLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
    <Field id="user-password" label={form.id ? 'New password (leave empty to keep the current one)' : 'Password'} help="At least 10 characters, with letters and numbers. Share it with the person privately. They can change it in Settings."><input id="user-password" type="password" autoComplete="new-password" required={!form.id} value={form.password} onChange={event => users.change('password', event.target.value)} /></Field>
    {form.id && !self && <label className="admin-check"><input type="checkbox" checked={form.is_active} onChange={event => users.change('is_active', event.target.checked)} />This person can sign in</label>}
  </FormDialog>}
  </AdminShell>;
}
