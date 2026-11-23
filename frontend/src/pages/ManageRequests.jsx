import { useEffect, useState } from 'react';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';

const STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];
const badgeClass = (s) => `badge status-${s.replace(/\s+/g, '-').toLowerCase()}`;

export default function ManageRequests() {
  const { confirm, notify } = useDialog();
  const [requests, setRequests] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [reviewing, setReviewing] = useState(null);
  const [decision, setDecision] = useState({ status: 'Approved', admin_remarks: '' });
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');

  const loadRequests = async (f = filters) => {
    try {
      setListError('');
      const res = await api.get('/adoption-requests', { params: f });
      setRequests(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const resetFilters = () => {
    const empty = { search: '', status: '' };
    setFilters(empty);
    loadRequests(empty);
  };

  const openReview = (r) => {
    setReviewing(r);
    setDecision({ status: 'Approved', admin_remarks: '' });
    setError('');
  };

  const saveDecision = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.patch(`/adoption-requests/${reviewing.id}/decision`, decision);
      setReviewing(null);
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleDelete = async (r) => {
    const ok = await confirm({
      title: 'Delete this request?',
      message: `Request #${r.id} for ${r.cat_name} will be removed. This cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/adoption-requests/${r.id}`);
      notify(`Request #${r.id} deleted.`);
      loadRequests();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not delete', 'error');
    }
  };

  return (
    <div>
      <h2>Manage Requests</h2>

      {reviewing && (
        <form className="cat-form" onSubmit={saveDecision}>
          <h3>Review request #{reviewing.id}</h3>
          <p><strong>Cat:</strong> {reviewing.cat_name} ({reviewing.breed || 'breed unknown'})</p>
          <p><strong>Requested by:</strong> {reviewing.requested_by} ({reviewing.requester_email})</p>
          <p><strong>Contact:</strong> {reviewing.contact_number}</p>
          <p><strong>Home type:</strong> {reviewing.home_type}</p>
          <p><strong>Pet experience:</strong> {reviewing.pet_experience}</p>
          <p><strong>Reason:</strong> {reviewing.reason}</p>
          <p><strong>Agreed to the Adoption Agreement:</strong> {reviewing.agreed_at}</p>

          {error && <p className="error">{error}</p>}

          <label>
            Decision
            <select value={decision.status} onChange={(e) => setDecision({ ...decision, status: e.target.value })}>
              <option>Approved</option>
              <option>Rejected</option>
            </select>
          </label>
          <textarea rows="3" placeholder="Remarks (required when rejecting)"
            value={decision.admin_remarks}
            onChange={(e) => setDecision({ ...decision, admin_remarks: e.target.value })} />
          <div className="form-row">
            <button type="submit" className="btn">Save decision</button>
            <button type="button" className="btn secondary" onClick={() => setReviewing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="filter-bar">
        <input name="search" placeholder="Search cat, adopter, or reason" value={filters.search} onChange={handleFilter} />
        <select name="status" value={filters.status} onChange={handleFilter}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => loadRequests()}>Apply</button>
        <button className="secondary" onClick={resetFilters}>Reset</button>
      </div>

      {listError && <p className="error">{listError}</p>}

      <table className="data-table">
        <thead>
          <tr>
            <th>Cat</th><th>Name</th><th>Requested by</th><th>Home type</th>
            <th>Sent</th><th>Status</th><th>Remarks</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {requests.length === 0 ? (
            <tr><td colSpan="8">No requests found</td></tr>
          ) : (
            requests.map((r) => (
              <tr key={r.id}>
                <td>{r.cat_photo ? <img className="thumb" src={UPLOADS_URL + r.cat_photo} alt={r.cat_name} /> : '-'}</td>
                <td>{r.cat_name}</td>
                <td>{r.requested_by}<br /><small>Contact: {r.contact_number}</small></td>
                <td>{r.home_type}</td>
                <td>{new Date(r.created_at).toLocaleDateString()}</td>
                <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                <td>{r.admin_remarks || '-'}</td>
                <td>
                  {r.status === 'Pending' && (
                    <><button className="btn small" onClick={() => openReview(r)}>Review</button>{' '}</>
                  )}
                  {r.status !== 'Approved' && (
                    <button className="btn small danger" onClick={() => handleDelete(r)}>Delete</button>
                  )}
                  {r.status === 'Approved' && <span className="muted">Adoption record</span>}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}