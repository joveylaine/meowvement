import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';
import EmptyState from '../components/EmptyState';

const HOME_TYPES = [
  'House - owned',
  'House - rented',
  'Apartment or condo - owned',
  'Apartment or condo - rented',
  'Dorm or boarding house',
];

const EXPERIENCE = ['First-time owner', 'Had pets before', 'Currently have pets'];
const badgeClass = (s) => `badge status-${(s || '').replace(/\s+/g, '-').toLowerCase()}`;

const ACTIVE_STATUSES = ['Pending'];
const HISTORY_STATUSES = ['Approved', 'Rejected', 'Cancelled'];

export default function MyRequests() {
  const { confirm, notify } = useDialog();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active');
  const [editing, setEditing] = useState(null);
  const [previewReq, setPreviewReq] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [form, setForm] = useState({ home_type: '', pet_experience: '', contact_number: '', reason: '' });
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadRequests = async () => {
    try {
      setLoading(true);
      setListError('');
      const res = await api.get('/adoption-requests/mine');
      setRequests(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (previewReq) setPreviewReq(null);
        else if (editing) setEditing(null);
      } else if (previewReq) {
        if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, +(z + 0.5).toFixed(1)));
        else if (e.key === '-') setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)));
        else if (e.key === '0') setZoom(1);
      }
    };
    if (previewReq || editing) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewReq, editing]);

  const openLightbox = (r) => {
    setZoom(1);
    setPreviewReq(r);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      home_type: r.home_type,
      pet_experience: r.pet_experience,
      contact_number: r.contact_number,
      reason: r.reason,
    });
    setError('');
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setSaving(true);
      await api.put(`/adoption-requests/${editing.id}`, form);
      notify(`Request for ${editing.cat_name} updated.`);
      setEditing(null);
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (r) => {
    const ok = await confirm({
      title: 'Cancel this request?',
      message: `Your adoption request for ${r.cat_name} will be cancelled, and the cat will be open to other adopters again.`,
      confirmText: 'Cancel request',
      cancelText: 'Keep request',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.patch(`/adoption-requests/${r.id}/cancel`);
      notify('Request cancelled.');
      loadRequests();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not cancel', 'error');
    }
  };

  const activeCount = requests.filter((r) => ACTIVE_STATUSES.includes(r.status)).length;
  const historyCount = requests.filter((r) => HISTORY_STATUSES.includes(r.status)).length;

  const filteredRequests = requests.filter((r) => {
    if (tab === 'active') return ACTIVE_STATUSES.includes(r.status);
    if (tab === 'history') return HISTORY_STATUSES.includes(r.status);
    return true;
  });

  const TABS = [
    { id: 'active', label: 'Active', count: activeCount },
    { id: 'history', label: 'History', count: historyCount },
    { id: 'all', label: 'All', count: requests.length },
  ];

  const emptyTitle =
    tab === 'active'
      ? 'No pending adoption requests'
      : tab === 'history'
        ? 'No past adoption decisions yet'
        : 'No adoption requests sent yet';

  const emptySubtitle =
    tab === 'active'
      ? 'You have no applications currently waiting for shelter review. Ready to meet a rescue cat?'
      : tab === 'history'
        ? 'Approved, rejected, or cancelled adoption applications will appear here.'
        : 'Browse our adoptable rescue cats and submit an application when you find your match!';

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Member Activity</span>
          <h2>My Requests</h2>
        </div>
      </div>

      {/* Status Pill Tabs */}
      <div className="status-tab-row" role="tablist" aria-label="Filter my adoption requests">
        {TABS.map((t) => {
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`status-tab-pill ${isActive ? 'active' : ''}`}
              onClick={(e) => {
                setTab(t.id);
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
            >
              <span>{t.label}</span>
              <span className="status-tab-count">{t.count}</span>
            </button>
          );
        })}
      </div>

      {/* Zoomable Cat Photo Lightbox */}
      {previewReq && previewReq.cat_photo && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1050 }}
          onClick={() => setPreviewReq(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Photo of ${previewReq.cat_name}`}
        >
          <div className="lightbox-modal" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <strong style={{ textTransform: 'capitalize' }}>
                  {previewReq.cat_name} &bull; Request #{previewReq.id}
                </strong>
                <p className="muted" style={{ margin: '2px 0 0', fontSize: 12.5 }}>
                  Status: {previewReq.status}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <button
                  type="button"
                  className="btn small secondary"
                  onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))}
                  disabled={zoom <= 1}
                  aria-label="Zoom out"
                >
                  &minus;
                </button>
                <button
                  type="button"
                  className="btn small secondary"
                  onClick={() => setZoom(1)}
                  style={{ minWidth: 54 }}
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  className="btn small secondary"
                  onClick={() => setZoom((z) => Math.min(3, +(z + 0.5).toFixed(1)))}
                  disabled={zoom >= 3}
                  aria-label="Zoom in"
                >
                  +
                </button>
                <button
                  type="button"
                  className="lightbox-close"
                  onClick={() => setPreviewReq(null)}
                  aria-label="Close photo preview"
                >
                  &times;
                </button>
              </div>
            </div>

            <div
              className="lightbox-img-wrap"
              style={{
                overflow: zoom > 1 ? 'auto' : 'hidden',
                cursor: zoom > 1 ? 'zoom-out' : 'zoom-in',
              }}
              onClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
            >
              <img
                src={UPLOADS_URL + previewReq.cat_photo}
                alt={previewReq.cat_name}
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: 'transform 0.18s ease',
                }}
              />
            </div>

            {previewReq.reason && <p className="lightbox-desc">{previewReq.reason}</p>}
          </div>
        </div>
      )}

      {/* Edit Adoption Request Modal */}
      {editing && (
        <div
          className="modal-backdrop"
          onClick={() => setEditing(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Edit request for ${editing.cat_name}`}
        >
          <form className="review-modal cat-modal" onSubmit={handleSave} onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <span className="dash-eyebrow" style={{ marginBottom: 2 }}>Update Application</span>
                <h3 style={{ margin: 0, fontSize: 19, textTransform: 'capitalize' }}>
                  Edit Request for {editing.cat_name}
                </h3>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setEditing(null)}
                aria-label="Close edit modal"
              >
                &times;
              </button>
            </div>

            {error && <p className="error">{error}</p>}

            <div className="cat-modal-grid">
              <div className="review-field-group">
                <label className="review-label" htmlFor="req-edit-home">Home Type *</label>
                <select
                  id="req-edit-home"
                  className="review-select"
                  name="home_type"
                  value={form.home_type}
                  onChange={handleChange}
                  required
                >
                  {HOME_TYPES.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="req-edit-exp">Experience with Pets *</label>
                <select
                  id="req-edit-exp"
                  className="review-select"
                  name="pet_experience"
                  value={form.pet_experience}
                  onChange={handleChange}
                  required
                >
                  {EXPERIENCE.map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="review-field-group">
              <label className="review-label" htmlFor="req-edit-contact">Contact Number *</label>
              <input
                id="req-edit-contact"
                className="review-input"
                name="contact_number"
                value={form.contact_number}
                onChange={handleChange}
                required
              />
            </div>

            <div className="review-field-group">
              <label className="review-label" htmlFor="req-edit-reason">Why do you want to adopt? *</label>
              <textarea
                id="req-edit-reason"
                className="review-textarea"
                name="reason"
                rows="3"
                value={form.reason}
                onChange={handleChange}
                required
              />
            </div>

            <div className="review-modal-actions">
              <button type="button" className="btn secondary" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {listError && <p className="error">{listError}</p>}

      {loading ? (
        <p className="muted">Loading your adoption requests...</p>
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          subtitle={emptySubtitle}
          action={
            <Link className="btn small" to="/cats">
              Browse Cats &rarr;
            </Link>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="table-wrap desktop-only-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cat</th>
                  <th>Name</th>
                  <th>Home Type</th>
                  <th>Sent</th>
                  <th>Status</th>
                  <th>Shelter Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.cat_photo ? (
                        <button
                          type="button"
                          className="thumb-btn"
                          onClick={() => openLightbox(r)}
                          title="Click to view & zoom photo"
                        >
                          <img className="thumb" src={UPLOADS_URL + r.cat_photo} alt={r.cat_name} />
                        </button>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>
                      <strong style={{ textTransform: 'capitalize' }}>{r.cat_name}</strong>
                    </td>
                    <td>{r.home_type}</td>
                    <td className="nowrap">
                      {new Date(r.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                    <td style={{ maxWidth: 260 }}>{r.admin_remarks || '-'}</td>
                    <td className="nowrap">
                      {r.status === 'Pending' ? (
                        <>
                          <button className="btn small" onClick={() => openEdit(r)}>Edit</button>{' '}
                          <button className="btn small danger" onClick={() => handleCancel(r)}>Cancel request</button>
                        </>
                      ) : (
                        <span className="muted">Locked</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (<= 768px) */}
          <div className="mobile-report-cards">
            {filteredRequests.map((r) => {
              const isPending = r.status === 'Pending';

              return (
                <article key={r.id} className="m-report-card">
                  <div className="m-report-head">
                    {r.cat_photo ? (
                      <button
                        type="button"
                        className="thumb-btn"
                        onClick={() => openLightbox(r)}
                        title="Tap to view & zoom photo"
                      >
                        <img className="m-report-thumb" src={UPLOADS_URL + r.cat_photo} alt={r.cat_name} />
                      </button>
                    ) : (
                      <div className="m-report-thumb m-report-no-photo">No Photo</div>
                    )}

                    <div className="m-report-title-col">
                      <div className="m-report-top-line">
                        <span className="m-report-id">#{r.id}</span>
                        <span className={badgeClass(r.status)}>{r.status}</span>
                      </div>
                      <h4 className="m-report-address" style={{ textTransform: 'capitalize' }}>
                        {r.cat_name}
                      </h4>
                      <div className="m-report-sub">
                        Sent{' '}
                        {new Date(r.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                        {r.home_type ? ` • ${r.home_type}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="m-report-meta">
                    {r.pet_experience && (
                      <div className="m-report-row">
                        <span className="m-report-label">Experience</span>
                        <span className="m-report-val">{r.pet_experience}</span>
                      </div>
                    )}
                    {r.reason && (
                      <div className="m-report-row">
                        <span className="m-report-label">Reason</span>
                        <span className="m-report-val">{r.reason}</span>
                      </div>
                    )}
                    <div className="m-report-row">
                      <span className="m-report-label">Shelter Note</span>
                      <span className="m-report-val">{r.admin_remarks || 'Awaiting shelter review'}</span>
                    </div>
                  </div>

                  <div className="m-report-actions">
                    {isPending ? (
                      <>
                        <button type="button" className="btn small" onClick={() => openEdit(r)}>
                          Edit
                        </button>
                        <button type="button" className="btn small danger" onClick={() => handleCancel(r)}>
                          Cancel Request
                        </button>
                      </>
                    ) : (
                      <span
                        className="muted m-report-full-btn"
                        style={{ textAlign: 'center', fontSize: 12.5, padding: '6px 0' }}
                      >
                        {r.status === 'Approved'
                          ? '✓ Approved — contact shelter for pickup details'
                          : 'This request is closed'}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}