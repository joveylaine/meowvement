import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/DialogProvider';

const emptyForm = { full_name: '', email: '', password: '', contact_number: '', address: '', role: 'client' };

export default function ManageUsers() {
  const { confirm, notify } = useDialog();
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ search: '', role: '' });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');

  const loadUsers = async (f = filters) => {
    try {
      setListError('');
      const res = await api.get('/users', { params: f });
      setUsers(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const resetFilters = () => {
    const empty = { search: '', role: '' };
    setFilters(empty);
    loadUsers(empty);
  };

  const handleForm = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const openAdd = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
    setShowForm(true);
  };

  const openEdit = (u) => {
    setForm({
      full_name: u.full_name, email: u.email, password: '',
      contact_number: u.contact_number || '', address: u.address || '', role: u.role,
    });
    setEditingId(u.id);
    setError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) await api.put(`/users/${editingId}`, form);
      else await api.post('/users', form);
      setShowForm(false);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleDelete = async (u) => {
    const ok = await confirm({
      title: 'Delete this account?',
      message: `${u.full_name} (${u.email}) will be permanently removed. This cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/users/${u.id}`);
      notify(`${u.full_name}'s account was deleted.`);
      loadUsers();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not delete', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Manage Users</h2>
        <button className="btn" onClick={openAdd}>+ Add User</button>
      </div>

      {showForm && (
        <form className="cat-form" onSubmit={handleSubmit}>
          <h3>{editingId ? 'Edit User' : 'Add User'}</h3>
          {error && <p className="error">{error}</p>}

          <div className="form-grid">
            <input name="full_name" placeholder="Full name (required)" value={form.full_name} onChange={handleForm} required />
            <input name="email" type="email" placeholder="Email (required)" value={form.email} onChange={handleForm}
              required disabled={Boolean(editingId)} />
            <select name="role" value={form.role} onChange={handleForm} disabled={editingId === me.id}>
              <option value="client">Client</option>
              <option value="admin">Admin</option>
            </select>
            <input name="contact_number" placeholder="Contact number" value={form.contact_number} onChange={handleForm} />
            <input name="address" placeholder="Address" value={form.address} onChange={handleForm} />
            <input name="password" type="password" autoComplete="new-password"
              placeholder={editingId ? 'New password (leave blank to keep)' : 'Password (min 8 characters)'}
              value={form.password} onChange={handleForm} required={!editingId} />
          </div>

          <div className="form-row">
            <button type="submit" className="btn">{editingId ? 'Save changes' : 'Add user'}</button>
            <button type="button" className="btn secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="filter-bar">
        <input name="search" placeholder="Search name or email" value={filters.search} onChange={handleFilter} />
        <select name="role" value={filters.role} onChange={handleFilter}>
          <option value="">All roles</option>
          <option value="client">Client</option>
          <option value="admin">Admin</option>
        </select>
        <button onClick={() => loadUsers()}>Apply</button>
        <button className="secondary" onClick={resetFilters}>Reset</button>
      </div>

      {listError && <p className="error">{listError}</p>}

      <table className="data-table">
        <thead>
          <tr>
            <th>Name</th><th>Email</th><th>Contact</th><th>Address</th>
            <th>Role</th><th>Registered</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr><td colSpan="7">No users found</td></tr>
          ) : (
            users.map((u) => (
              <tr key={u.id}>
                <td>{u.full_name}{u.id === me.id ? ' (you)' : ''}</td>
                <td>{u.email}</td>
                <td>{u.contact_number || '-'}</td>
                <td>{u.address || '-'}</td>
                <td><span className="badge">{u.role}</span></td>
                <td>{u.registered}</td>
                <td>
                  <button className="btn small" onClick={() => openEdit(u)}>Edit</button>{' '}
                  {u.id !== me.id && (
                    <button className="btn small danger" onClick={() => handleDelete(u)}>Delete</button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}