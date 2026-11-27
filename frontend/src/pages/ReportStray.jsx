import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useDialog } from '../components/DialogProvider';
import LocationPicker, { splitLocation, joinLocation } from '../components/LocationPicker';

export default function ReportStray() {
  const { notify } = useDialog();
  const navigate = useNavigate();
  const [form, setForm] = useState({ location: '', date_seen: '', looks_owned: '', description: '' });
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const today = new Date().toISOString().split('T')[0];

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    if (photo) data.append('photo', photo);

    try {
      await api.post('/stray-reports', data);
      notify('Report submitted. The shelter will review it.');
      navigate('/my-reports');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Community Rescue</span>
          <h2>Report a Stray</h2>
          <p className="muted" style={{ margin: 0 }}>
            Pin the location on the map or use your GPS so shelter staff can locate the cat quickly.
          </p>
        </div>
      </div>

      <form className="cat-form" onSubmit={handleSubmit}>
        {error && <p className="error">{error}</p>}

        <label>
          Location (pin on map or edit landmark details below)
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
            Does the cat look owned? (required: collar, friendly, well-fed)
            <select name="looks_owned" value={form.looks_owned} onChange={handleChange} required>
              <option value="" disabled>Select an option</option>
              <option value="not_sure">Not sure</option>
              <option value="no">No, it looks like a stray</option>
              <option value="yes">Yes, it may have an owner</option>
            </select>
          </label>
        </div>

        <textarea
          name="description"
          rows="4"
          placeholder="Describe the cat (required: color, size, condition, injuries)"
          value={form.description}
          onChange={handleChange}
          required
        />

        <label>
          Photo (required, JPG, PNG, WEBP, max 2 MB){' '}
          <input type="file" accept="image/*" required onChange={(e) => setPhoto(e.target.files[0])} />
        </label>

        <div className="form-row">
          <button type="submit" className="btn">Submit report</button>
        </div>
      </form>
    </div>
  );
}