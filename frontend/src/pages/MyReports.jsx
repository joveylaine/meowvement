import { useEffect, useState } from 'react';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';
import LocationPicker, { splitLocation, joinLocation } from '../components/LocationPicker';

const OWNED_LABEL = { yes: 'Yes', no: 'No', not_sure: 'Not sure' };
const badgeClass = (s) => `badge status-${s.replace(/\s+/g, '-').toLowerCase()}`;

// Hide raw coordinates from the client table while keeping them in the database for admins
const formatLocation = (loc) => (loc ? loc.replace(/\s*\(-?\d+\.\d+,\s*-?\d+\.\d+\)/, '') : '-');

export default function MyReports() {
  const { confirm, notify } = useDialog();
  const [reports, setReports] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ location: '', date_seen: '', looks_owned: 'not_sure', description: '' });
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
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
    const ok = await confirm({
      title: 'Delete this report?',
      message: `Your report at "${formatLocation(r.location)}" will be removed. This cannot be undone.`,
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

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Member Activity</span>
          <h2>My Reports</h2>
        </div>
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
            placeholder="Pinned address will appear here (you can also add landmarks)"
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
            {reports.length === 0 ? (
              <tr><td colSpan="7" className="muted">You have not reported any strays yet</td></tr>
            ) : (
              reports.map((r) => (
                <tr key={r.id}>
                  <td>{r.photo ? <img className="thumb" src={UPLOADS_URL + r.photo} alt="stray" /> : '-'}</td>
                  <td>{formatLocation(r.location)}</td>
                  <td>{r.date_seen || '-'}</td>
                  <td>{OWNED_LABEL[r.looks_owned]}</td>
                  <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                  <td>{r.remarks || '-'}</td>
                  <td>
                    {r.status === 'Reported' ? (
                      <>
                        <button className="btn small" onClick={() => openEdit(r)}>Edit</button>{' '}
                        <button className="btn small danger" onClick={() => handleDelete(r)}>Delete</button>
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
    </div>
  );
}