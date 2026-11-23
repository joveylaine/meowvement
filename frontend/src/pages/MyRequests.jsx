import { useEffect, useState } from 'react';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';

const HOME_TYPES = [
  'House - owned', 'House - rented',
  'Apartment or condo - owned', 'Apartment or condo - rented',
  'Dorm or boarding house',
];
const EXPERIENCE = ['First-time owner', 'Had pets before', 'Currently have pets'];
const badgeClass = (s) => `badge status-${s.replace(/\s+/g, '-').toLowerCase()}`;

export default function MyRequests() {
  const { confirm, notify } = useDialog();
  const [requests, setRequests] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ home_type: '', pet_experience: '', contact_number: '', reason: '' });
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');

  const loadRequests = async () => {
    try {
      setListError('');
      const res = await api.get('/adoption-requests/mine');
      setRequests(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      home_type: r.home_type, pet_experience: r.pet_experience,
      contact_number: r.contact_number, reason: r.reason,
    });
    setError('');
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.put(`/adoption-requests/${editing.id}`, form);
      setEditing(null);
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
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

  return (
    <div>
      <h2>My Requests</h2>

      {editing && (
        <form className="cat-form" onSubmit={handleSave}>
          <h3>Edit request for {editing.cat_name}</h3>
          {error && <p className="error">{error}</p>}
          <div className="form-grid two">
            <label>
              Home type (required)
              <select name="home_type" value={form.home_type} onChange={handleChange} required>
                {HOME_TYPES.map((h) => <option key={h}>{h}</option>)}
              </select>
            </label>
            <label>
              Experience with pets (required)
              <select name="pet_experience" value={form.pet_experience} onChange={handleChange} required>
                {EXPERIENCE.map((x) => <option key={x}>{x}</option>)}
              </select>
            </label>
          </div>
          <label>
            Contact number (required)
            <input name="contact_number" value={form.contact_number} onChange={handleChange} required />
          </label>
          <label>
            Why do you want to adopt? (required)
            <textarea name="reason" rows="3" value={form.reason} onChange={handleChange} required />
          </label>
          <div className="form-row">
            <button type="submit" className="btn">Save changes</button>
            <button type="button" className="btn secondary" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {listError && <p className="error">{listError}</p>}

      <table className="data-table">
        <thead>
          <tr>
            <th>Cat</th><th>Name</th><th>Home type</th><th>Sent</th>
            <th>Status</th><th>Shelter remarks</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {requests.length === 0 ? (
            <tr><td colSpan="7">You have not sent any adoption requests yet</td></tr>
          ) : (
            requests.map((r) => (
              <tr key={r.id}>
                <td>{r.cat_photo ? <img className="thumb" src={UPLOADS_URL + r.cat_photo} alt={r.cat_name} /> : '-'}</td>
                <td>{r.cat_name}</td>
                <td>{r.home_type}</td>
                <td>{new Date(r.created_at).toLocaleDateString()}</td>
                <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                <td>{r.admin_remarks || '-'}</td>
                <td>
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
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}