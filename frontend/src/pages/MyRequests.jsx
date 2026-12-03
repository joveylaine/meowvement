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

function MeowvementCertLogo() {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <img
        src="/logo.png"
        alt="Meowvement Logo"
        onError={() => setImgFailed(true)}
        style={{
          width: 96,
          height: 96,
          borderRadius: '50%',
          objectFit: 'cover',
          border: '4px solid #c89b3c',
          background: '#E5A93B',
          boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
          marginBottom: 14,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: 96,
        height: 96,
        borderRadius: '50%',
        border: '4px solid #c89b3c',
        background: 'radial-gradient(circle at 30% 30%, #F3C25B, #D99626)',
        boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
        margin: '0 auto 14px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#231E1B',
      }}
      aria-label="Meowvement Official Emblem"
    >
      <svg width="46" height="46" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
        <path d="M18 14 L24 24 Q32 21 40 24 L46 14 L49 28 Q52 35 49 43 Q45 52 32 52 Q19 52 15 43 Q12 35 15 28 Z" />
        <circle cx="25" cy="34" r="2.6" fill="#F3C25B" />
        <circle cx="39" cy="34" r="2.6" fill="#F3C25B" />
        <path d="M29 39 L35 39 L32 42 Z" fill="#F3C25B" />
      </svg>
      <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1, marginTop: -4 }}>MM</span>
    </div>
  );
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
                margin: 0 !important;
                box-shadow: none !important;
              }
              .no-print-cert { display: none !important; }
            }
          `}</style>

          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 640,
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#fff',
              borderRadius: 16,
              boxShadow: '0 24px 60px rgba(0,0,0,0.28)',
            }}
          >
            <div
              id="adoption-certificate-sheet"
              style={{
                background: 'linear-gradient(180deg, #fffdf8 0%, #fdf6e9 100%)',
                padding: 'clamp(18px, 4vw, 28px) clamp(14px, 4vw, 28px) clamp(16px, 3vw, 24px)',
                border: '8px double #c89b3c',
                margin: 'clamp(8px, 2vw, 14px)',
                borderRadius: 10,
                textAlign: 'center',
                color: '#2c221e',
                position: 'relative',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: 2.5,
                  textTransform: 'uppercase',
                  color: '#9a6b21',
                }}
              >
                Meowvement Cat Rescue &amp; Shelter
              </div>

              <h2
                style={{
                  margin: '6px 0 4px',
                  fontSize: 'clamp(20px, 5vw, 27px)',
                  fontFamily: 'Georgia, serif',
                  color: '#3b2416',
                }}
              >
                Certificate of Official Adoption
              </h2>

              <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#6e5a4f' }}>
                Certificate No.{' '}
                <strong>
                  MV-{new Date(certReq.created_at).getFullYear()}-{String(certReq.id).padStart(4, '0')}
                </strong>
              </p>

              {/* Meowvement Circular Logo */}
              <MeowvementCertLogo />

              <p style={{ margin: '4px 0', fontSize: 13.5, color: '#5c493e' }}>
                This document proudly certifies that
              </p>

              <div
                style={{
                  fontSize: 'clamp(18px, 4.5vw, 22px)',
                  fontWeight: 700,
                  color: '#2c221e',
                  borderBottom: '1px solid #d9c39e',
                  display: 'inline-block',
                  padding: '2px 24px 4px',
                  margin: '4px 0 10px',
                  textTransform: 'capitalize',
                }}
              >
                {getAdopterName(certReq)}
              </div>

              <p style={{ margin: '4px 0', fontSize: 13.5, color: '#5c493e' }}>
                has officially welcomed into a loving forever home
              </p>

              <div
                style={{
                  fontSize: 'clamp(24px, 6vw, 30px)',
                  fontWeight: 800,
                  fontFamily: 'Georgia, serif',
                  color: '#b45309',
                  margin: '4px 0 16px',
                  textTransform: 'capitalize',
                }}
              >
                {certReq.cat_name}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 8,
                  background: 'rgba(255,255,255,0.78)',
                  border: '1px solid #ead8b8',
                  borderRadius: 8,
                  padding: '10px 10px',
                  marginBottom: 18,
                  fontSize: 12,
                }}
              >
                <div>
                  <div style={{ color: '#8a7366', fontSize: 11 }}>Date Approved</div>
                  <strong>
                    {new Date(certReq.updated_at || certReq.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </strong>
                </div>
                <div>
                  <div style={{ color: '#8a7366', fontSize: 11 }}>Home Environment</div>
                  <strong>{certReq.home_type}</strong>
                </div>
                <div>
                  <div style={{ color: '#8a7366', fontSize: 11 }}>Shelter Status</div>
                  <strong style={{ color: '#15803d' }}>Verified &amp; Approved</strong>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  gap: 10,
                  paddingTop: 6,
                  fontSize: 11.5,
                  color: '#6e5a4f',
                }}
              >
                <div style={{ textAlign: 'left' }}>
                  <div style={{ borderTop: '1px solid #8a7366', paddingTop: 4, minWidth: 145 }}>
                    Meowvement Shelter Admin
                  </div>
                  <span style={{ fontSize: 10.5 }}>Authorized Adoption Coordinator</span>
                </div>

                <div
                  style={{
                    border: '2px solid #15803d',
                    color: '#15803d',
                    borderRadius: 999,
                    padding: '4px 12px',
                    fontWeight: 700,
                    fontSize: 11,
                    letterSpacing: 1,
                    textTransform: 'uppercase',
                    flexShrink: 0,
                  }}
                >
                  &#10003; Official Seal
                </div>
              </div>
            </div>

            <div
              className="no-print-cert"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                padding: '0 16px 16px',
              }}
            >
              <button type="button" className="btn secondary" onClick={() => setCertReq(null)}>
                Close
              </button>
              <button type="button" className="btn" onClick={() => window.print()}>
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