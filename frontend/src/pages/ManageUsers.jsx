import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/DialogProvider';
import CatAvatar, { getSavedCatAvatar } from '../components/CatAvatar';
import SuccessDialog from '../components/SuccessDialog';
import EmptyState from '../components/EmptyState';

const emptyForm = {
  full_name: '',
  email: '',
  password: '',
  contact_number: '',
  address: '',
  role: 'client',
};

const ROLE_TABS = [
  { id: '', label: 'All' },
  { id: 'client', label: 'Clients' },
  { id: 'admin', label: 'Admins' },
];

const roleBadgeStyle = (role) =>
  role === 'admin'
    ? { background: '#1E1C1A', color: '#F0B65A' }
    : { background: '#DCE8FF', color: '#1D4E9E' };

export default function ManageUsers() {
  const { confirm, notify } = useDialog();
  const { user: me } = useAuth();
  const searchInputRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', role: '' });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [saving, setSaving] = useState(false);
  const [successDialog, setSuccessDialog] = useState(null);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setListError('');
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && showForm) setShowForm(false);
    };
    if (showForm) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showForm]);

  // Primary (earliest) admin account acts as the Head Admin
  const headAdminId = useMemo(() => {
    const adminIds = users
      .filter((u) => u.role === 'admin')
      .map((u) => Number(u.id))
      .filter((id) => Number.isFinite(id));
    return adminIds.length > 0 ? Math.min(...adminIds) : null;
  }, [users]);

  const isHeadAdmin = headAdminId !== null && Number(me?.id) === headAdminId;

  const canEditTarget = (u) => isHeadAdmin || u.role !== 'admin' || Number(u.id) === Number(me?.id);
  const canDeleteTarget = (u) =>
    Number(u.id) !== Number(me?.id) && (isHeadAdmin || u.role !== 'admin');

  const roleCounts = useMemo(() => ({
    '': users.length,
    client: users.filter((u) => u.role === 'client').length,
    admin: users.filter((u) => u.role === 'admin').length,
  }), [users]);

  const filteredUsers = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const filtered = users.filter((u) => {
      if (filters.role && u.role !== filters.role) return false;
      if (!q) return true;

      const haystack = `${u.full_name || ''} ${u.email || ''} ${u.contact_number || ''} ${u.address || ''} #${u.id}`.toLowerCase();
      return haystack.includes(q);
    });

    // Clients on top (newest first), Admins at the bottom with newer admins directly above Head Admin
    return [...filtered].sort((a, b) => {
      const rankA = a.role === 'admin' ? 1 : 0;
      const rankB = b.role === 'admin' ? 1 : 0;
      if (rankA !== rankB) return rankA - rankB;

      if (a.role === 'admin') {
        if (Number(a.id) === headAdminId) return 1;
        if (Number(b.id) === headAdminId) return -1;
      }

      const dateDiff = String(b.registered || '').localeCompare(String(a.registered || ''));
      if (dateDiff !== 0) return dateDiff;
      return Number(b.id) - Number(a.id);
    });
  }, [users, filters, headAdminId]);

  const hasActiveFilters = Boolean(filters.search.trim() || filters.role);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const clearSearch = () => {
    setFilters((prev) => ({ ...prev, search: '' }));
    searchInputRef.current?.focus();
  };
  const resetFilters = () => {
    setFilters({ search: '', role: '' });
    searchInputRef.current?.focus();
  };

  const handleForm = (e) => {
    const { name, value } = e.target;
    if (name === 'role' && !isHeadAdmin) return;
    setForm({ ...form, [name]: value });
  };

  const openAdd = () => {
    setForm({ ...emptyForm, role: 'client' });
    setEditingId(null);
    setError('');
    setShowForm(true);
  };

  const openEdit = (u) => {
    if (!canEditTarget(u)) {
      notify('Only the Head Admin can edit other admin accounts.', 'error');
      return;
    }
    setForm({
      full_name: u.full_name,
      email: u.email,
      password: '',
      contact_number: u.contact_number || '',
      address: u.address || '',
      role: u.role,
    });
    setEditingId(u.id);
    setError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setSaving(true);
      const payload = isHeadAdmin ? form : { ...form, role: editingId ? form.role : 'client' };
      const roleLabel = payload.role === 'admin' ? 'Shelter Admin' : 'Client';
      if (editingId) {
        await api.put(`/users/${editingId}`, payload);
        setShowForm(false);
        setSuccessDialog({
          eyebrow: 'Account Settings',
          title: 'User Account Updated',
          message: `"${payload.full_name}" has been updated (${roleLabel}).`,
        });
      } else {
        await api.post('/users', payload);
        setShowForm(false);
        setSuccessDialog({
          eyebrow: 'New Shelter Account',
          title: 'User Account Created',
          message: `A new ${roleLabel} account for "${payload.full_name}" has been created.`,
        });
      }
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u) => {
    if (!canDeleteTarget(u)) {
      notify('Only the Head Admin can remove admin accounts.', 'error');
      return;
    }
    const ok = await confirm({
      title: 'Delete this account?',
      message: `${u.full_name} (${u.email}) will be permanently removed. This cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/users/${u.id}`);
      setSuccessDialog({
        eyebrow: 'Account Removed',
        title: 'User Account Deleted',
        message: `${u.full_name}'s account has been permanently removed.`,
      });
      loadUsers();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not delete', 'error');
    }
  };

  return (
    <div>
      <SuccessDialog
        dialog={successDialog}
        onClose={() => setSuccessDialog(null)}
        avatarId={getSavedCatAvatar(me?.id)}
        userName={me?.full_name || 'Admin'}
      />

      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Shelter Operations</span>
          <h2>Manage Users</h2>
        </div>
        <button className="btn" onClick={openAdd}>+ Add User</button>
      </div>

      {/* Role Filter Pill Tabs */}
      <div className="status-tab-row" role="tablist" aria-label="Filter users by role">
        {ROLE_TABS.map((tab) => {
          const isActive = filters.role === tab.id;
          return (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`status-tab-pill ${isActive ? 'active' : ''}`}
              onClick={(e) => {
                setFilters({ ...filters, role: tab.id });
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
            >
              <span>{tab.label}</span>
              <span className="status-tab-count">{roleCounts[tab.id] ?? 0}</span>
            </button>
          );
        })}
      </div>

      {/* Add / Edit User Modal */}
      {showForm && (
        <div
          className="modal-backdrop"
          onClick={() => setShowForm(false)}
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit User' : 'Add User'}
        >
          <form className="review-modal cat-modal" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <span className="dash-eyebrow" style={{ marginBottom: 2 }}>
                  {editingId ? 'Account Settings' : 'New Shelter Account'}
                </span>
                <h3 style={{ margin: 0, fontSize: 19 }}>
                  {editingId ? `Edit ${form.full_name || 'User'}` : 'Add User'}
                </h3>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setShowForm(false)}
                aria-label="Close user modal"
              >
                &times;
              </button>
            </div>

            {error && <p className="error">{error}</p>}

            <div className="cat-modal-grid">
              <div className="review-field-group">
                <label className="review-label" htmlFor="user-name">Full Name *</label>
                <input
                  id="user-name"
                  className="review-input"
                  name="full_name"
                  placeholder="e.g., Juan Dela Cruz"
                  value={form.full_name}
                  onChange={handleForm}
                  required
                />
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="user-role">Account Role</label>
                <select
                  id="user-role"
                  className="review-select"
                  name="role"
                  value={form.role}
                  onChange={handleForm}
                  disabled={!isHeadAdmin || Number(editingId) === Number(me?.id)}
                >
                  <option value="client">Client (Community Member)</option>
                  <option value="admin">Admin (Shelter Staff)</option>
                </select>
                {!isHeadAdmin && (
                  <small className="muted" style={{ display: 'block', marginTop: 4, fontSize: 11.5 }}>
                    Only the Head Admin can assign or modify admin roles.
                  </small>
                )}
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="user-email">Email Address *</label>
                <input
                  id="user-email"
                  className="review-input"
                  name="email"
                  type="email"
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={handleForm}
                  required
                  disabled={Boolean(editingId)}
                />
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="user-contact">Contact Number</label>
                <input
                  id="user-contact"
                  className="review-input"
                  name="contact_number"
                  placeholder="09XXXXXXXXX"
                  value={form.contact_number}
                  onChange={handleForm}
                />
              </div>
            </div>

            <div className="review-field-group">
              <label className="review-label" htmlFor="user-address">Home Address</label>
              <input
                id="user-address"
                className="review-input"
                name="address"
                placeholder="Street, Barangay, City"
                value={form.address}
                onChange={handleForm}
              />
            </div>

            <div className="review-field-group">
              <label className="review-label" htmlFor="user-password">
                {editingId ? 'New Password (optional)' : 'Password *'}
              </label>
              <input
                id="user-password"
                className="review-input"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder={editingId ? 'Leave blank to keep current password' : 'Minimum 8 characters'}
                value={form.password}
                onChange={handleForm}
                required={!editingId}
              />
            </div>

            <div className="review-modal-actions">
              <button type="button" className="btn secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add User'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Accessible Live Search & Role Filter Bar */}
      <div className="mv-search-bar" role="search" aria-label="Filter users">
        <div className="mv-search-input-wrap">
          <svg
            className="mv-search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <label htmlFor="user-search-input" className="mv-sr-only">
            Search users by name, email, contact, or address
          </label>
          <input
            ref={searchInputRef}
            id="user-search-input"
            type="search"
            name="search"
            placeholder="Search name, email, contact, or address..."
            value={filters.search}
            onChange={handleFilter}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && filters.search) {
                e.stopPropagation();
                clearSearch();
              }
            }}
          />
          {filters.search && (
            <button
              type="button"
              className="mv-search-clear"
              onClick={clearSearch}
              aria-label="Clear search text"
              title="Clear search"
            >
              &times;
            </button>
          )}
        </div>

        <label htmlFor="user-role-filter" className="mv-sr-only">
          Filter by account role
        </label>
        <select
          id="user-role-filter"
          name="role"
          className="mv-status-select"
          value={filters.role}
          onChange={handleFilter}
        >
          <option value="">All roles</option>
          <option value="client">Client</option>
          <option value="admin">Admin</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn small secondary" onClick={resetFilters}>
            Reset
          </button>
        )}
      </div>

      {listError && <p className="error">{listError}</p>}

      {loading ? (
        <p className="muted">Loading user accounts...</p>
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No matching users' : 'No user accounts yet'}
          subtitle={
            hasActiveFilters
              ? 'No accounts matched your current search or role filter.'
              : 'Click "+ Add User" above to create a staff or client account.'
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="table-wrap desktop-only-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Contact</th>
                  <th>Address</th>
                  <th>Role</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const isPrimary = Number(u.id) === headAdminId;
                  const editable = canEditTarget(u);
                  const deletable = canDeleteTarget(u);
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <CatAvatar avatarId={u.avatar_id || 'initials'} name={u.full_name} size={34} />
                          <div>
                            <strong>{u.full_name}</strong>
                            {Number(u.id) === Number(me?.id) && (
                              <span className="muted" style={{ fontSize: 12 }}> (you)</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{u.email}</td>
                      <td className="nowrap">{u.contact_number || '-'}</td>
                      <td style={{ maxWidth: 260 }}>{u.address || '-'}</td>
                      <td>
                        <span className="badge" style={{ ...roleBadgeStyle(u.role), textTransform: 'capitalize' }}>
                          {isPrimary ? 'Head Admin' : u.role}
                        </span>
                      </td>
                      <td className="nowrap">{u.registered}</td>
                      <td className="nowrap">
                        {editable ? (
                          <button className="btn small" onClick={() => openEdit(u)}>Edit</button>
                        ) : (
                          <span className="muted" style={{ fontSize: 12 }}>Protected</span>
                        )}{' '}
                        {deletable && (
                          <button className="btn small danger" onClick={() => handleDelete(u)}>Delete</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (<= 768px) */}
          <div className="mobile-report-cards">
            {filteredUsers.map((u) => {
              const isMe = Number(u.id) === Number(me?.id);
              const isPrimary = Number(u.id) === headAdminId;
              const editable = canEditTarget(u);
              const deletable = canDeleteTarget(u);
              return (
                <article key={u.id} className="m-report-card">
                  <div className="m-report-head">
                    <div
                      className="m-report-thumb"
                      style={{
                        background: 'var(--white)',
                        border: '1px solid #E5D4B3',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <CatAvatar avatarId={u.avatar_id || 'initials'} name={u.full_name} size={46} />
                    </div>

                    <div className="m-report-title-col">
                      <div className="m-report-top-line">
                        <span className="m-report-id">#{u.id}</span>
                        <span className="badge" style={{ ...roleBadgeStyle(u.role), textTransform: 'capitalize' }}>
                          {isPrimary ? 'Head Admin' : u.role}
                        </span>
                      </div>
                      <h4 className="m-report-address">
                        {u.full_name}
                        {isMe && <span className="muted" style={{ fontWeight: 500, fontSize: 12.5 }}> (you)</span>}
                      </h4>
                      <div className="m-report-sub">{u.email}</div>
                    </div>
                  </div>

                  <div className="m-report-meta">
                    <div className="m-report-row">
                      <span className="m-report-label">Contact</span>
                      <span className="m-report-val">{u.contact_number || 'Not provided'}</span>
                    </div>
                    <div className="m-report-row">
                      <span className="m-report-label">Address</span>
                      <span className="m-report-val">{u.address || 'Not provided'}</span>
                    </div>
                    <div className="m-report-row">
                      <span className="m-report-label">Joined</span>
                      <span className="m-report-val">{u.registered}</span>
                    </div>
                  </div>

                  {editable && (
                    <div className="m-report-actions">
                      <button
                        type="button"
                        className={`btn small ${!deletable ? 'm-report-full-btn' : ''}`}
                        onClick={() => openEdit(u)}
                      >
                        Edit Account
                      </button>
                      {deletable && (
                        <button type="button" className="btn small danger" onClick={() => handleDelete(u)}>
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}