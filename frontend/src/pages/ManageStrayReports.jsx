import { useEffect, useState } from 'react';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';

const STATUSES = ['Reported', 'Under Review', 'Possible Owner', 'Rescued', 'In Shelter', 'Rejected'];
const OWNED_LABEL = { yes: 'Yes', no: 'No', not_sure: 'Not sure' };
const badgeClass = (s) => `badge status-${s.replace(/\s+/g, '-').toLowerCase()}`;

export default function ManageStrayReports() {
  const { confirm, notify } = useDialog();
  const [reports, setReports] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [reviewing, setReviewing] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'Under Review', remarks: '' });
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
      setReviewing(null);
      loadReports();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleDelete = async (r) => {
    const ok = await confirm({
      title: 'Delete this report?',
      message: `Report #${r.id} at "${r.location}" will be removed. This cannot be undone.`,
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
      <h2>Manage Stray Reports</h2>

      {reviewing && (
        <form className="cat-form" onSubmit={saveReview}>
          <h3>Review report #{reviewing.id}</h3>
          <p><strong>Location:</strong> {reviewing.location}</p>
          <p><strong>Description:</strong> {reviewing.description || '-'}</p>
          {error && <p className="error">{error}</p>}
          <label>
            Status
            <select value={reviewForm.status} onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <textarea rows="3" placeholder="Remarks (required for Rejected and Possible Owner)"
            value={reviewForm.remarks} onChange={(e) => setReviewForm({ ...reviewForm, remarks: e.target.value })} />
          <div className="form-row">
            <button type="submit" className="btn">Save</button>
            <button type="button" className="btn secondary" onClick={() => setReviewing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="filter-bar">
        <input name="search" placeholder="Search location, description, or reporter" value={filters.search} onChange={handleFilter} />
        <select name="status" value={filters.status} onChange={handleFilter}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => loadReports()}>Apply</button>
        <button className="secondary" onClick={resetFilters}>Reset</button>
      </div>

      {listError && <p className="error">{listError}</p>}

      <table className="data-table">
        <thead>
          <tr>
            <th>Photo</th><th>Reported by</th><th>Location</th><th>Date seen</th>
            <th>Looks owned</th><th>Status</th><th>Remarks</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {reports.length === 0 ? (
            <tr><td colSpan="8">No reports found</td></tr>
          ) : (
            reports.map((r) => (
              <tr key={r.id}>
                <td>{r.photo ? <img className="thumb" src={UPLOADS_URL + r.photo} alt="stray" /> : '-'}</td>
                <td>{r.reported_by}<br /><small>{r.contact || ''}</small></td>
                <td>{r.location}</td>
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
  );
}