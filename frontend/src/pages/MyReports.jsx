import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';
import LocationPicker, { splitLocation, joinLocation } from '../components/LocationPicker';

const OWNED_LABEL = { yes: 'Yes', no: 'No', not_sure: 'Not sure' };
const badgeClass = (s) => `badge status-${s.replace(/\s+/g, '-').toLowerCase()}`;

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
  const [tab, setTab] = useState('active');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ location: '', date_seen: '', looks_owned: 'not_sure', description: '' });
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState(location.state?.submittedReport || null);
  const today = new Date().toISOString().split('T')[0];

  const loadReports = async () => {
    try {
      setListError('');
      const res = await api.get('/stray-reports/mine');
      setReports(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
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
      await api.put(`/stray-reports/${editing.id}`, data);
      notify('Report updated.');
      setEditing(null);
      loadReports();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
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
              <button
                type="button"
                className="btn"
                onClick={closeReceipt}
              >
                Done
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => navigate('/cats')}
              >
                Browse Cats
              </button>
            </div>
          </div>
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

      <div className="tabs">
        <button
          type="button"
          className={`tab ${tab === 'active' ? 'active' : ''}`}
          onClick={() => setTab('active')}
        >
          Active ({activeCount})
        </button>
        <button
          type="button"
          className={`tab ${tab === 'completed' ? 'active' : ''}`}
          onClick={() => setTab('completed')}
        >
          History ({completedCount})
        </button>
        <button
          type="button"
          className={`tab ${tab === 'all' ? 'active' : ''}`}
          onClick={() => setTab('all')}
        >
          All ({reports.length})
        </button>
      </div>

      {editing && (
        <form className="cat-form" onSubmit={handleSave}>
          <h3>Edit Report</h3>
          {error && <p className="error">{error}</p>}
          <label>
            Location
            <LocationPicker
              value={form.location}
              onChange={(loc) => setForm((prev) => ({ ...prev, location: loc }))}
            />
            <input
              name="location"
              placeholder="Location"
              value={splitLocation(form.location).address}
              onChange={(e) => {
                const { coords } = splitLocation(form.location);
                setForm((prev) => ({ ...prev, location: joinLocation(e.target.value, coords) }));
              }}
              required
            />
          </label>
          <div className="form-grid two">
            <label>
              Date seen (required)
              <input type="date" name="date_seen" max={today} value={form.date_seen} onChange={handleChange} required />
            </label>
            <label>
              Does the cat look owned? (required)
              <select name="looks_owned" value={form.looks_owned} onChange={handleChange} required>
                <option value="not_sure">Not sure</option>
                <option value="no">No, it looks like a stray</option>
                <option value="yes">Yes, it may have an owner</option>
              </select>
            </label>
          </div>
          <textarea name="description" rows="3" placeholder="Description (required)" value={form.description} onChange={handleChange} required />
          <label>
            Photo {editing.photo ? '(leave empty to keep the current one)' : '(required)'}{' '}
            <input type="file" accept="image/*" required={!editing.photo} onChange={(e) => setPhoto(e.target.files[0])} />
          </label>
          <div className="form-row">
            <button type="submit" className="btn">Save changes</button>
            <button type="button" className="btn secondary" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {listError && <p className="error">{listError}</p>}

      {filteredReports.length === 0 ? (
        <div className="reports-empty-card">
          <InteractiveTurnCat />
          <p className="reports-empty-title">{emptyMessage}</p>
          <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>
            See a cat in need around your neighborhood? Use the <strong>+ Report a Stray</strong> button above.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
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
                  <td>{r.photo ? <img className="thumb" src={UPLOADS_URL + r.photo} alt="stray" /> : '-'}</td>
                  <td>{splitLocation(r.location).address || '-'}</td>
                  <td className="nowrap">{r.date_seen || '-'}</td>
                  <td>{OWNED_LABEL[r.looks_owned]}</td>
                  <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                  <td>{r.remarks || '-'}</td>
                  <td>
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
      )}
    </div>
  );
}