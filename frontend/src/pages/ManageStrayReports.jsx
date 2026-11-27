import { useEffect, useState } from 'react';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';
import { splitLocation } from '../components/LocationPicker';

const STATUSES = ['Reported', 'Under Review', 'Possible Owner', 'Rescued', 'In Shelter', 'Rejected'];
const OWNED_LABEL = { yes: 'Yes', no: 'No', not_sure: 'Not sure' };
const badgeClass = (s) => `badge status-${s.replace(/\s+/g, '-').toLowerCase()}`;

function getMapsUrl(location) {
  const { address, coords } = splitLocation(location);
  const query = coords ? `${coords[0]},${coords[1]}` : address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export default function ManageStrayReports() {
  const { confirm, notify } = useDialog();
  const [reports, setReports] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [reviewing, setReviewing] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'Under Review', remarks: '' });
  const [previewReport, setPreviewReport] = useState(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');

  const loadReports = async (f = filters) => {
    try {
      setListError('');
      const res = await api.get('/stray-reports', { params: f });
      setReports(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') setPreviewReport(null);
    };
    if (previewReport) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewReport]);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const resetFilters = () => {
    const empty = { search: '', status: '' };
    setFilters(empty);
    loadReports(empty);
  };

  const openReview = (r) => {
    setReviewing(r);
    setReviewForm({ status: r.status, remarks: r.remarks || '' });
    setError('');
  };

  const saveReview = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.patch(`/stray-reports/${reviewing.id}/status`, reviewForm);
      notify(`Report #${reviewing.id} updated.`);
      setReviewing(null);
      loadReports();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleDelete = async (r) => {
    const cleanAddr = splitLocation(r.location).address;
    const ok = await confirm({
      title: 'Delete this report?',
      message: `Report #${r.id} at "${cleanAddr}" will be removed. This cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/stray-reports/${r.id}`);
      notify(`Report #${r.id} deleted.`);
      loadReports();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not delete', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Shelter Operations</span>
          <h2>Manage Stray Reports</h2>
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {previewReport && previewReport.photo && (
        <div
          className="modal-backdrop"
          onClick={() => setPreviewReport(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Stray report photo preview"
        >
          <div className="lightbox-modal" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <strong>
                  Report #{previewReport.id} &bull; {splitLocation(previewReport.location).address}
                </strong>
                <p className="muted" style={{ margin: '2px 0 0' }}>
                  Reported by {previewReport.reported_by}{' '}
                  {previewReport.date_seen ? `on ${previewReport.date_seen}` : ''} &bull;{' '}
                  <a href={getMapsUrl(previewReport.location)} target="_blank" rel="noreferrer" className="map-ext-link">
                    Open in Google Maps ↗
                  </a>
                </p>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setPreviewReport(null)}
                aria-label="Close image preview"
              >
                &times;
              </button>
            </div>

            <div className="lightbox-img-wrap">
              <img
                src={UPLOADS_URL + previewReport.photo}
                alt={`Stray at ${splitLocation(previewReport.location).address}`}
              />
            </div>

            {previewReport.description && (
              <p className="lightbox-desc">{previewReport.description}</p>
            )}
          </div>
        </div>
      )}

      {reviewing && (
        <form className="cat-form" onSubmit={saveReview}>
          <h3>Review Report #{reviewing.id}</h3>
          <div className="review-preview-row">
            {reviewing.photo && (
              <img
                src={UPLOADS_URL + reviewing.photo}
                alt="stray"
                className="review-thumb clickable"
                title="Click to enlarge"
                onClick={() => setPreviewReport(reviewing)}
              />
            )}
            <div>
              <p>
                <strong>Location:</strong> {splitLocation(reviewing.location).address}{' '}
                <a href={getMapsUrl(reviewing.location)} target="_blank" rel="noreferrer" className="map-ext-link">
                  (Open in Google Maps ↗)
                </a>
              </p>
              <p style={{ marginTop: 4 }}><strong>Description:</strong> {reviewing.description || '-'}</p>
            </div>
          </div>
          {error && <p className="error">{error}</p>}
          <label>
            Status
            <select value={reviewForm.status} onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <textarea
            rows="3"
            placeholder="Remarks (required for Rejected and Possible Owner)"
            value={reviewForm.remarks}
            onChange={(e) => setReviewForm({ ...reviewForm, remarks: e.target.value })}
          />
          <div className="form-row">
            <button type="submit" className="btn">Save</button>
            <button type="button" className="btn secondary" onClick={() => setReviewing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="filter-bar">
        <input
          name="search"
          placeholder="Search location, description, or reporter"
          value={filters.search}
          onChange={handleFilter}
        />
        <select name="status" value={filters.status} onChange={handleFilter}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => loadReports()}>Apply</button>
        <button className="secondary" onClick={resetFilters}>Reset</button>
      </div>

      {listError && <p className="error">{listError}</p>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Photo</th>
              <th>Reported By</th>
              <th>Location</th>
              <th>Date Seen</th>
              <th>Looks Owned</th>
              <th>Status</th>
              <th>Remarks</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {reports.length === 0 ? (
              <tr><td colSpan="8" className="muted">No reports found</td></tr>
            ) : (
              reports.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.photo ? (
                      <button
                        type="button"
                        className="thumb-btn"
                        onClick={() => setPreviewReport(r)}
                        title="Click to view full photo"
                      >
                        <img className="thumb" src={UPLOADS_URL + r.photo} alt="stray" />
                      </button>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>
                    <strong>{r.reported_by}</strong>
                    <br />
                    <small className="muted">{r.contact || ''}</small>
                  </td>
                  <td>
                    <div>{splitLocation(r.location).address}</div>
                    <a href={getMapsUrl(r.location)} target="_blank" rel="noreferrer" className="map-ext-link">
                      Open in Google Maps ↗
                    </a>
                  </td>
                  <td>{r.date_seen || '-'}</td>
                  <td>{OWNED_LABEL[r.looks_owned]}</td>
                  <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                  <td>{r.remarks || '-'}</td>
                  <td>
                    <button className="btn small" onClick={() => openReview(r)}>Review</button>{' '}
                    <button className="btn small danger" onClick={() => handleDelete(r)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}