import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/DialogProvider';

export default function Profile() {
  const { confirm, notify } = useDialog();
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ full_name: '', contact_number: '', address: '' });
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [pwNotice, setPwNotice] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    api.get('/users/me')
      .then((res) => {
        setProfile(res.data);
        setForm({
          full_name: res.data.full_name,
          contact_number: res.data.contact_number || '',
          address: res.data.address || '',
        });
      })
      .catch((err) => setError(err.response?.data?.message || err.message));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handlePw = (e) => setPw({ ...pw, [e.target.name]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await api.put('/users/me', form);
      updateUser({ full_name: res.data.full_name });
      setNotice('Profile saved.');
      setTimeout(() => setNotice(''), 5000);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwNotice('');
    if (pw.new_password !== pw.confirm) {
      setPwError('The new passwords do not match');
      return;
    }
    try {
      await api.patch('/users/me/password', {
        current_password: pw.current_password,
        new_password: pw.new_password,
      });
      setPw({ current_password: '', new_password: '', confirm: '' });
      setPwNotice('Password changed.');
      setTimeout(() => setPwNotice(''), 5000);
    } catch (err) {
      setPwError(err.response?.data?.message || 'Something went wrong');
    }
  };

  if (!profile) return error ? <p className="error">{error}</p> : <p>Loading...</p>;

  return (
    <div>
      <h2>Profile</h2>
      <p className="muted">Role: {profile.role} &middot; Member since {profile.member_since}</p>

      <form className="cat-form narrow" onSubmit={saveProfile}>
        <h3>My details</h3>
        {notice && <div className="status-banner success">&#10003; {notice}</div>}
        {error && <p className="error">{error}</p>}
        <label>
          Email (cannot be changed)
          <input value={profile.email} disabled />
        </label>
        <label>
          Full name (required)
          <input name="full_name" value={form.full_name} onChange={handleChange} required />
        </label>
        <label>
          Contact number
          <input name="contact_number" value={form.contact_number} onChange={handleChange} />
        </label>
        <label>
          Address
          <input name="address" value={form.address} onChange={handleChange} />
        </label>
        <div className="form-row">
          <button type="submit" className="btn">Save changes</button>
        </div>
      </form>

      <form className="cat-form narrow" onSubmit={savePassword}>
        <h3>Change password</h3>
        {pwNotice && <div className="status-banner success">&#10003; {pwNotice}</div>}
        {pwError && <p className="error">{pwError}</p>}
        <label>
          Current password
          <input type="password" name="current_password" autoComplete="current-password"
            value={pw.current_password} onChange={handlePw} required />
        </label>
        <label>
          New password (min 8 characters)
          <input type="password" name="new_password" autoComplete="new-password"
            value={pw.new_password} onChange={handlePw} required />
        </label>
        <label>
          Confirm new password
          <input type="password" name="confirm" autoComplete="new-password"
            value={pw.confirm} onChange={handlePw} required />
        </label>
        <div className="form-row">
          <button type="submit" className="btn">Change password</button>
        </div>
      </form>
    </div>
  );
}