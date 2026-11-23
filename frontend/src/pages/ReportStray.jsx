import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useDialog } from '../components/DialogProvider';

export default function ReportStray() {
  const { confirm, notify } = useDialog();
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
      <h2>Report a Stray</h2>
      <p>Tell us where you saw the cat. The shelter staff will review your report.</p>

      <form className="cat-form" onSubmit={handleSubmit}>
        {error && <p className="error">{error}</p>}

        <input name="location" placeholder="Where did you see the cat? (street, barangay, landmark)"
          value={form.location} onChange={handleChange} required />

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

        <textarea name="description" rows="4" placeholder="Describe the cat (required: color, size, condition, injuries)"
          value={form.description} onChange={handleChange} required />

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