import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getPhotoUrl } from '../api';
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

function getAdopterName(req) {
  if (req?.full_name) return req.full_name;
  if (req?.adopter_name) return req.adopter_name;
  try {
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.full_name) return payload.full_name;
      if (payload.name) return payload.name;
      if (payload.email) return payload.email.split('@')[0];
    }
  } catch {
    // ignore token parse errors
  }
  return 'Registered Meowvement Adopter';
}

export default function MyRequests() {
  const { confirm, notify } = useDialog();
  const [searchParams] = useSearchParams();

  const initialTab = searchParams.get('tab');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(
    ['active', 'history', 'all'].includes(initialTab) ? initialTab : 'active'
  );
  const [autoSwitched, setAutoSwitched] = useState(Boolean(initialTab));
  const [editing, setEditing] = useState(null);
  const [previewReq, setPreviewReq] = useState(null);
  const [certReq, setCertReq] = useState(null);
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
      const rows = res.data;
      setRequests(rows);

      if (!autoSwitched) {
        const hasActive = rows.some((r) => ACTIVE_STATUSES.includes(r.status));
        const hasHistory = rows.some((r) => HISTORY_STATUSES.includes(r.status));
        if (!hasActive && hasHistory) {
          setTab('history');
        }
        setAutoSwitched(true);
      }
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
        if (certReq) setCertReq(null);
        else if (previewReq) setPreviewReq(null);
        else if (editing) setEditing(null);
      } else if (previewReq) {
        if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, +(z + 0.5).toFixed(1)));
        else if (e.key === '-') setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)));
        else if (e.key === '0') setZoom(1);
      }
    };
    if (previewReq || editing || certReq) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewReq, editing, certReq]);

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

      {/* Digital Adoption Certificate Modal */}
      {certReq && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1060, padding: 16 }}
          onClick={() => setCertReq(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Adoption Certificate for ${certReq.cat_name}`}
        >
          <style>{`
            @media print {
              body * { visibility: hidden !important; }
              #adoption-certificate-sheet, #adoption-certificate-sheet * { visibility: visible !important; }
              #adoption-certificate-sheet {
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                max-width: 100% !important;
                max-height: none !important;
                overflow: visible !important;
                margin: 0 !important;
                border-radius: 0 !important;
                box-shadow: none !important;
              }
              .no-print-cert { display: none !important; }
            }
          `}</style>

          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 480,
              maxHeight: '86vh',
              display: 'flex',
              flexDirection: 'column',
              background: '#FCF9F2',
              borderRadius: 18,
              border: '1px solid #E5DEC9',
              overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(24, 18, 14, 0.34)',
            }}
          >
            {/* Scrollable Certificate Content */}
            <div style={{ overflowY: 'auto', padding: 12 }}>
              <div
                id="adoption-certificate-sheet"
                style={{
                  background: '#FFFDF9',
                  border: '1.5px solid #DEC99B',
                  borderRadius: 12,
                  overflow: 'hidden',
                  textAlign: 'center',
                  color: '#231E1B',
                }}
              >
                {/* Brand Header Banner */}
                <div
                  style={{
                    background: '#231E1B',
                    color: '#FFFDF9',
                    padding: '14px 16px 15px',
                    borderBottom: '3px solid #E6A83A',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: 1.8,
                      textTransform: 'uppercase',
                      color: '#E6A83A',
                      marginBottom: 4,
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 13.5c-2.8 0-5.5 1.8-5.5 4.2 0 1.5 1.3 2.3 2.8 2.3 1 0 1.8-.4 2.7-.4s1.7.4 2.7.4c1.5 0 2.8-.8 2.8-2.3 0-2.4-2.7-4.2-5.5-4.2zm-5.2-2.2c1.1 0 2-1.1 2-2.5S7.9 6.3 6.8 6.3s-2 1.1-2 2.5.9 2.5 2 2.5zm10.4 0c1.1 0 2-1.1 2-2.5s-.9-2.5-2-2.5-2 1.1-2 2.5.9 2.5 2 2.5zM9.6 8.3c1 0 1.8-1 1.8-2.2S10.6 3.9 9.6 3.9s-1.8 1-1.8 2.2.8 2.2 1.8 2.2zm4.8 0c1 0 1.8-1 1.8-2.2s-.8-2.2-1.8-2.2-1.8 1-1.8 2.2.8 2.2 1.8 2.2z" />
                    </svg>
                    <span>Meowvement Rescue &amp; Adoption</span>
                  </div>

                  <h2
                    style={{
                      margin: 0,
                      fontSize: 'clamp(17px, 4.4vw, 21px)',
                      fontWeight: 700,
                      letterSpacing: 0.2,
                      color: '#FFFDF9',
                    }}
                  >
                    Official Adoption Certificate
                  </h2>

                  <div
                    style={{
                      display: 'inline-block',
                      marginTop: 6,
                      padding: '2px 10px',
                      borderRadius: 999,
                      background: 'rgba(230, 168, 58, 0.16)',
                      border: '1px solid rgba(230, 168, 58, 0.4)',
                      fontSize: 10.5,
                      fontWeight: 600,
                      color: '#F6D388',
                      letterSpacing: 0.5,
                    }}
                  >
                    No. MV-{new Date(certReq.created_at).getFullYear()}-{String(certReq.id).padStart(4, '0')}
                  </div>
                </div>

                {/* Certificate Body */}
                <div style={{ padding: '16px 16px 14px' }}>
                  {certReq.cat_photo && (
                    <div style={{ position: 'relative', display: 'inline-block', marginBottom: 10 }}>
                      <img
                        src={getPhotoUrl(certReq.cat_photo)}
                        alt={certReq.cat_name}
                        style={{
                          width: 74,
                          height: 74,
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '3px solid #E6A83A',
                          boxShadow: '0 4px 14px rgba(35, 30, 27, 0.14)',
                        }}
                      />
                    </div>
                  )}

                  <p style={{ margin: '0 0 3px', fontSize: 12, color: '#6E645C' }}>
                    This certifies that
                  </p>

                  <div
                    style={{
                      fontSize: 'clamp(17px, 4.3vw, 20px)',
                      fontWeight: 700,
                      color: '#231E1B',
                      borderBottom: '1.5px solid #E5DEC9',
                      display: 'inline-block',
                      padding: '0 18px 3px',
                      marginBottom: 8,
                      textTransform: 'capitalize',
                    }}
                  >
                    {getAdopterName(certReq)}
                  </div>

                  <p style={{ margin: '0 0 2px', fontSize: 12, color: '#6E645C' }}>
                    has officially welcomed into a loving home
                  </p>

                  <div
                    style={{
                      fontSize: 'clamp(22px, 5.5vw, 26px)',
                      fontWeight: 800,
                      color: '#B86B11',
                      marginBottom: 14,
                      textTransform: 'capitalize',
                    }}
                  >
                    {certReq.cat_name}
                  </div>

                  {/* Compact Details Bar */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 6,
                      background: '#F6F0E3',
                      border: '1px solid #E7DEC8',
                      borderRadius: 10,
                      padding: '9px 6px',
                      marginBottom: 14,
                      fontSize: 11,
                    }}
                  >
                    <div>
                      <div style={{ color: '#7C7269', fontSize: 10, marginBottom: 2 }}>Approved</div>
                      <strong style={{ color: '#231E1B' }}>
                        {new Date(certReq.updated_at || certReq.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </strong>
                    </div>
                    <div style={{ borderLeft: '1px solid #E2D7C0', borderRight: '1px solid #E2D7C0', padding: '0 4px' }}>
                      <div style={{ color: '#7C7269', fontSize: 10, marginBottom: 2 }}>Home Type</div>
                      <strong style={{ color: '#231E1B' }}>{certReq.home_type}</strong>
                    </div>
                    <div>
                      <div style={{ color: '#7C7269', fontSize: 10, marginBottom: 2 }}>Status</div>
                      <strong style={{ color: '#15803D' }}>Verified</strong>
                    </div>
                  </div>

                  {/* Signature & Official Seal */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      paddingTop: 4,
                      fontSize: 10.5,
                      color: '#6E645C',
                    }}
                  >
                    <div style={{ textAlign: 'left' }}>
                      <div
                        style={{
                          fontWeight: 700,
                          color: '#231E1B',
                          borderTop: '1px solid #B8AD9E',
                          paddingTop: 4,
                          minWidth: 132,
                        }}
                      >
                        Meowvement Shelter
                      </div>
                      <span style={{ fontSize: 10 }}>Adoption Coordinator</span>
                    </div>

                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        background: '#ECFDF5',
                        border: '1.5px solid #16A34A',
                        color: '#15803D',
                        borderRadius: 999,
                        padding: '4px 10px',
                        fontWeight: 700,
                        fontSize: 10,
                        letterSpacing: 0.8,
                        textTransform: 'uppercase',
                        flexShrink: 0,
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>Official Seal</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div
              className="no-print-cert"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '10px 14px 12px',
                background: '#F5EFE3',
                borderTop: '1px solid #E5DEC9',
              }}
            >
              <button type="button" className="btn small secondary" onClick={() => setCertReq(null)}>
                Close
              </button>
              <button type="button" className="btn small" onClick={() => window.print()}>
                Print / Save as PDF
              </button>
            </div>
          </div>
        </div>
      )}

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
                src={getPhotoUrl(previewReq.cat_photo)}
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
                          <img className="thumb" src={getPhotoUrl(r.cat_photo)} alt={r.cat_name} />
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
                      ) : r.status === 'Approved' ? (
                        <button type="button" className="btn small" onClick={() => setCertReq(r)}>
                          View Certificate
                        </button>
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
                        <img className="m-report-thumb" src={getPhotoUrl(r.cat_photo)} alt={r.cat_name} />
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
                    ) : r.status === 'Approved' ? (
                      <button
                        type="button"
                        className="btn small m-report-full-btn"
                        onClick={() => setCertReq(r)}
                      >
                        View Adoption Certificate
                      </button>
                    ) : (
                      <span
                        className="muted m-report-full-btn"
                        style={{ textAlign: 'center', fontSize: 12.5, padding: '6px 0' }}
                      >
                        This request is closed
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