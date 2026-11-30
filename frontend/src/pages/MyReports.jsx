import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';
import LocationPicker, { splitLocation, joinLocation } from '../components/LocationPicker';

const OWNED_LABEL = { yes: 'Yes', no: 'No', not_sure: 'Not sure' };
const badgeClass = (s) => `badge status-${(s || '').replace(/\s+/g, '-').toLowerCase()}`;

const ACTIVE_STATUSES = ['Reported', 'Under Review', 'Possible Owner'];
const COMPLETED_STATUSES = ['Rescued', 'In Shelter', 'Rejected'];

function InteractiveTurnCat() {
  const [turned, setTurned] = useState(false);

  return (
    <div
      className={`turn-cat-stage ${turned ? 'is-turned' : ''}`}
      onClick={() => setTurned((prev) => !prev)}
      role="button"
      tabIndex={0}
      aria-pressed={turned}
      aria-label={turned ? 'Cat facing you. Click to turn away.' : 'Cat turned away. Click to call the cat.'}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setTurned((prev) => !prev);
        }
      }}
    >
      <div className="turn-cat-bubble">
        {turned ? 'Meow! Spotted a stray?' : 'pspsps... tap me'}
      </div>

      <div className="turn-cat-avatar">
        {!turned ? (
          <svg width="110" height="110" viewBox="0 0 120 120" fill="none" aria-hidden="true">
            <ellipse cx="60" cy="104" rx="30" ry="6" fill="#E6DAC6" />
            <path
              className="cat-tail-swish"
              d="M74 92C92 92 101 80 96 67C92 57 83 61 86 70C88 77 82 83 72 84"
              stroke="#2B241D"
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <path
              d="M36 99C36 74 44 58 60 58C76 58 84 74 84 99C84 102 81 104 77 104H43C39 104 36 102 36 99Z"
              fill="#2B241D"
            />
            <path
              d="M52 67C56 64 64 64 68 67"
              stroke="#463B30"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M41 44L38 24L51 34C53.8 33.2 56.8 32.8 60 32.8C63.2 32.8 66.2 33.2 69 34L82 24L79 44C81.6 47.2 83 51 83 55.2C83 65.5 72.8 72 60 72C47.2 72 37 65.5 37 55.2C37 51 38.4 47.2 41 44Z"
              fill="#2B241D"
            />
            <path
              d="M55 48L60 44L65 48"
              stroke="#463B30"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <svg width="110" height="110" viewBox="0 0 120 120" fill="none" aria-hidden="true">
            <ellipse cx="60" cy="104" rx="30" ry="6" fill="#E6DAC6" />
            <path
              className="cat-tail-swish"
              d="M78 94C93 93 100 83 96 73"
              stroke="#2B241D"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M37 99C37 75 45 60 60 60C75 60 83 75 83 99C83 102 80 104 76 104H44C40 104 37 102 37 99Z"
              fill="#2B241D"
            />
            <path
              d="M52 72C52 67 68 67 68 72C68 80 64 86 60 86C56 86 52 80 52 72Z"
              fill="#F5EAD6"
            />
            <ellipse cx="50" cy="101" rx="6.5" ry="4" fill="#3B3128" />
            <ellipse cx="70" cy="101" rx="6.5" ry="4" fill="#3B3128" />
            <path
              d="M40 44L37 23L51 33.5C53.8 32.7 56.8 32.3 60 32.3C63.2 32.3 66.2 32.7 69 33.5L83 23L80 44C82.6 47.2 84 51 84 55.2C84 65.5 73.3 72 60 72C46.7 72 36 65.5 36 55.2C36 51 37.4 47.2 40 44Z"
              fill="#2B241D"
            />
            <path d="M43 40L41.5 29L50 35.5Z" fill="#F0B65A" />
            <path d="M77 40L78.5 29L70 35.5Z" fill="#F0B65A" />
            <ellipse cx="50.5" cy="51.5" rx="4.2" ry="4.8" fill="#F6C86E" />
            <ellipse cx="69.5" cy="51.5" rx="4.2" ry="4.8" fill="#F6C86E" />
            <ellipse cx="50.5" cy="51.5" rx="2" ry="3.4" fill="#1E1914" />
            <ellipse cx="69.5" cy="51.5" rx="2" ry="3.4" fill="#1E1914" />
            <circle cx="49.3" cy="50" r="1.1" fill="#FFFDF9" />
            <circle cx="68.3" cy="50" r="1.1" fill="#FFFDF9" />
            <path d="M58 57.5H62L60 60Z" fill="#F29B8E" />
            <path
              d="M55.5 61.5C57 63.2 59 63.2 60 61.2C61 63.2 63 63.2 64.5 61.5"
              stroke="#F5EAD6"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M30 53.5H41M31 58H41M79 53.5H90M79 58H89"
              stroke="#2B241D"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
}

export default function MyReports() {
  const { confirm, notify } = useDialog();
  const location = useLocation();
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active');
  const [editing, setEditing] = useState(null);
  const [previewReport, setPreviewReport] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [form, setForm] = useState({ location: '', date_seen: '', looks_owned: 'not_sure', description: '' });
  const [photo, setPhoto] = useState(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState('');
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [saving, setSaving] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState(location.state?.submittedReport || null);
  const today = new Date().toISOString().split('T')[0];

  const loadReports = async () => {
    try {
      setLoading(true);
      setListError('');
      const res = await api.get('/stray-reports/mine');
      setReports(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    if (location.state?.submittedReport) {
      setSubmittedInfo(location.state.submittedReport);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  useEffect(() => {
    if (!photo) {
      setEditPhotoPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setEditPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (previewReport) setPreviewReport(null);
        else if (editing) setEditing(null);
        else if (submittedInfo) setSubmittedInfo(null);
      } else if (previewReport) {
        if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, +(z + 0.5).toFixed(1)));
        else if (e.key === '-') setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)));
        else if (e.key === '0') setZoom(1);
      }
    };
    if (previewReport || editing || submittedInfo) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewReport, editing, submittedInfo]);

  const openLightbox = (r) => {
    setZoom(1);
    setPreviewReport(r);
  };

  const closeReceipt = () => {
    setSubmittedInfo(null);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      location: r.location,
      date_seen: r.date_seen || '',
      looks_owned: r.looks_owned,
      description: r.description || '',
    });
    setPhoto(null);
    setError('');
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    if (photo) data.append('photo', photo);

    try {
      setSaving(true);
      await api.put(`/stray-reports/${editing.id}`, data);
      notify('Report updated.');
      setEditing(null);
      loadReports();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r) => {
    const cleanAddr = splitLocation(r.location).address;
    const ok = await confirm({
      title: 'Delete this report?',
      message: `Your report at "${cleanAddr}" will be removed. This cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/stray-reports/${r.id}`);
      notify('Report deleted.');
      loadReports();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not delete', 'error');
    }
  };

  const activeCount = reports.filter((r) => ACTIVE_STATUSES.includes(r.status)).length;
  const completedCount = reports.filter((r) => COMPLETED_STATUSES.includes(r.status)).length;

  const filteredReports = reports.filter((r) => {
    if (tab === 'active') return ACTIVE_STATUSES.includes(r.status);
    if (tab === 'completed') return COMPLETED_STATUSES.includes(r.status);
    return true;
  });

  const emptyMessage =
    tab === 'active'
      ? 'You have no active stray reports right now.'
      : tab === 'completed'
        ? 'No rescued or completed reports in your history yet.'
        : 'You have not reported any strays yet.';

  const TABS = [
    { id: 'active', label: 'Active', count: activeCount },
    { id: 'completed', label: 'History', count: completedCount },
    { id: 'all', label: 'All', count: reports.length },
  ];

  return (
    <div>
      {/* Rescue Report Receipt Modal shown directly over My Reports */}
      {submittedInfo && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-title"
          onClick={closeReceipt}
        >
          <div className="mv-receipt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mv-receipt-status">
              <span className="mv-receipt-dot" aria-hidden="true" />
              <span>Report Submitted &middot; Pending Shelter Review</span>
            </div>

            <h3 id="receipt-title" className="mv-receipt-title">
              Thank you for looking out for a stray!
            </h3>
            <p className="mv-receipt-sub">
              Your report is now listed in your reports below. Shelter staff will review the pinned
              location and update your status soon.
            </p>

            <div className="mv-receipt-card">
              <div className="mv-receipt-main">
                {submittedInfo.preview && (
                  <img
                    src={submittedInfo.preview}
                    alt="Reported stray"
                    className="mv-receipt-thumb"
                  />
                )}
                <div className="mv-receipt-meta">
                  <div className="mv-receipt-row">
                    <span className="mv-receipt-label">Pinned Location</span>
                    <span className="mv-receipt-val">
                      {submittedInfo.address || 'Pinned map coordinates'}
                    </span>
                  </div>
                  <div className="mv-receipt-row">
                    <span className="mv-receipt-label">Date Seen</span>
                    <span className="mv-receipt-val">{submittedInfo.date_seen}</span>
                  </div>
                </div>
              </div>

              {submittedInfo.tags?.length > 0 && (
                <div className="mv-receipt-tags-wrap">
                  <span className="mv-receipt-label">Noted Details</span>
                  <div className="mv-receipt-tags">
                    {submittedInfo.tags.map((tag) => (
                      <span key={tag} className="mv-receipt-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mv-receipt-actions">
              <button type="button" className="btn" onClick={closeReceipt}>
                Done
              </button>
              <button type="button" className="btn secondary" onClick={() => navigate('/cats')}>
                Browse Cats
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zoomable Stray Photo Lightbox */}
      {previewReport && previewReport.photo && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1050 }}
          onClick={() => setPreviewReport(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Stray Report #${previewReport.id}`}
        >
          <div className="lightbox-modal" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <strong>Stray Report #{previewReport.id}</strong>
                <p className="muted" style={{ margin: '2px 0 0', fontSize: 12.5 }}>
                  {splitLocation(previewReport.location).address} &bull; {previewReport.status}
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
                  onClick={() => setPreviewReport(null)}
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
                src={UPLOADS_URL + previewReport.photo}
                alt="Reported stray"
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: 'transform 0.18s ease',
                }}
              />
            </div>

            {previewReport.description && (
              <p className="lightbox-desc">{previewReport.description}</p>
            )}
          </div>
        </div>
      )}

      {/* Edit Report Modal */}
      {editing && (
        <div
          className="modal-backdrop"
          onClick={() => setEditing(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Edit Report #${editing.id}`}
        >
          <form className="review-modal cat-modal" onSubmit={handleSave} onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <span className="dash-eyebrow" style={{ marginBottom: 2 }}>Update Submission</span>
                <h3 style={{ margin: 0, fontSize: 19 }}>Edit Report #{editing.id}</h3>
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

            <div className="review-field-group">
              <label className="review-label">Pinned Location</label>
              <LocationPicker
                value={form.location}
                onChange={(loc) => setForm((prev) => ({ ...prev, location: loc }))}
              />
              <input
                className="review-input"
                name="location"
                placeholder="Pinned address or nearby landmarks"
                value={splitLocation(form.location).address}
                onChange={(e) => {
                  const { coords } = splitLocation(form.location);
                  setForm((prev) => ({ ...prev, location: joinLocation(e.target.value, coords) }));
                }}
                required
              />
            </div>

            <div className="cat-modal-grid">
              <div className="review-field-group">
                <label className="review-label" htmlFor="edit-rep-date">Date Seen *</label>
                <input
                  id="edit-rep-date"
                  className="review-input"
                  type="date"
                  name="date_seen"
                  max={today}
                  value={form.date_seen}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="edit-rep-owned">Does the cat look owned? *</label>
                <select
                  id="edit-rep-owned"
                  className="review-select"
                  name="looks_owned"
                  value={form.looks_owned}
                  onChange={handleChange}
                  required
                >
                  <option value="not_sure">Not sure</option>
                  <option value="no">No, it looks like a stray</option>
                  <option value="yes">Yes, it may have an owner</option>
                </select>
              </div>
            </div>

            <div className="review-field-group">
              <label className="review-label" htmlFor="edit-rep-desc">Description &amp; Notes *</label>
              <textarea
                id="edit-rep-desc"
                className="review-textarea"
                name="description"
                rows="3"
                placeholder="Condition, coat color, behavior, or landmarks..."
                value={form.description}
                onChange={handleChange}
                required
              />
            </div>

            <div className="cat-upload-row">
              {editPhotoPreview || editing.photo ? (
                <img
                  src={editPhotoPreview || UPLOADS_URL + editing.photo}
                  alt="Stray preview"
                  className="cat-upload-preview"
                />
              ) : (
                <div className="cat-upload-placeholder">No Photo</div>
              )}
              <div className="cat-upload-info">
                <span className="review-label">Stray Cat Photo</span>
                <p className="muted" style={{ margin: '2px 0 8px', fontSize: 12.5 }}>
                  {editing.photo ? 'Leave empty to keep your current photo.' : 'JPG, PNG, or WEBP up to 2 MB.'}
                </p>
                <label className="btn small secondary file-pick-btn">
                  {editPhotoPreview || editing.photo ? 'Change Photo' : 'Choose Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    required={!editing.photo}
                    onChange={(e) => setPhoto(e.target.files[0])}
                    hidden
                  />
                </label>
              </div>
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

      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Member Activity</span>
          <h2>My Reports</h2>
        </div>
        <Link className="btn small" to="/report-stray">
          + Report a Stray
        </Link>
      </div>

      {/* Status Pill Tabs */}
      <div className="status-tab-row" role="tablist" aria-label="Filter my stray reports">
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

      {listError && <p className="error">{listError}</p>}

      {loading ? (
        <p className="muted">Loading your reports...</p>
      ) : filteredReports.length === 0 ? (
        <div className="reports-empty-card">
          <InteractiveTurnCat />
          <p className="reports-empty-title">{emptyMessage}</p>
          <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
            See a cat in need around your neighborhood? Use the <strong>+ Report a Stray</strong> button above.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="table-wrap desktop-only-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Location</th>
                  <th>Date Seen</th>
                  <th>Looks Owned</th>
                  <th>Status</th>
                  <th>Shelter Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.photo ? (
                        <button
                          type="button"
                          className="thumb-btn"
                          onClick={() => openLightbox(r)}
                          title="Click to view & zoom photo"
                        >
                          <img className="thumb" src={UPLOADS_URL + r.photo} alt="stray" />
                        </button>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>{splitLocation(r.location).address || '-'}</td>
                    <td className="nowrap">{r.date_seen || '-'}</td>
                    <td>{OWNED_LABEL[r.looks_owned]}</td>
                    <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                    <td style={{ maxWidth: 260 }}>{r.remarks || '-'}</td>
                    <td className="nowrap">
                      {r.status === 'Reported' ? (
                        <>
                          <button className="btn small" onClick={() => openEdit(r)}>Edit</button>{' '}
                          <button className="btn small danger" onClick={() => handleDelete(r)}>Delete</button>
                        </>
                      ) : ACTIVE_STATUSES.includes(r.status) ? (
                        <span className="muted" title="Shelter staff are currently reviewing this report">
                          In Progress
                        </span>
                      ) : (
                        <span className="muted" title="This report has been finalized">
                          Closed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (<= 768px) */}
          <div className="mobile-report-cards">
            {filteredReports.map((r) => {
              const cleanAddr = splitLocation(r.location).address || 'Pinned location';
              const isEditable = r.status === 'Reported';
              const isInProgress = ACTIVE_STATUSES.includes(r.status) && !isEditable;

              return (
                <article key={r.id} className="m-report-card">
                  <div className="m-report-head">
                    {r.photo ? (
                      <button
                        type="button"
                        className="thumb-btn"
                        onClick={() => openLightbox(r)}
                        title="Tap to view & zoom photo"
                      >
                        <img className="m-report-thumb" src={UPLOADS_URL + r.photo} alt="Reported stray" />
                      </button>
                    ) : (
                      <div className="m-report-thumb m-report-no-photo">No Photo</div>
                    )}

                    <div className="m-report-title-col">
                      <div className="m-report-top-line">
                        <span className="m-report-id">#{r.id}</span>
                        <span className={badgeClass(r.status)}>{r.status}</span>
                      </div>
                      <h4 className="m-report-address">{cleanAddr}</h4>
                      <div className="m-report-sub">
                        Seen {r.date_seen || 'Unknown date'} &bull; Owned: {OWNED_LABEL[r.looks_owned] || 'Not sure'}
                      </div>
                    </div>
                  </div>

                  <div className="m-report-meta">
                    {r.description && (
                      <div className="m-report-row">
                        <span className="m-report-label">Details</span>
                        <span className="m-report-val">{r.description}</span>
                      </div>
                    )}
                    <div className="m-report-row">
                      <span className="m-report-label">Shelter Note</span>
                      <span className="m-report-val">{r.remarks || 'Awaiting shelter review'}</span>
                    </div>
                  </div>

                  <div className="m-report-actions">
                    {isEditable ? (
                      <>
                        <button type="button" className="btn small" onClick={() => openEdit(r)}>
                          Edit
                        </button>
                        <button type="button" className="btn small danger" onClick={() => handleDelete(r)}>
                          Delete
                        </button>
                      </>
                    ) : (
                      <span
                        className="muted m-report-full-btn"
                        style={{ textAlign: 'center', fontSize: 12.5, padding: '6px 0' }}
                      >
                        {isInProgress
                          ? 'Shelter staff are currently reviewing this report'
                          : 'This report has been finalized'}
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