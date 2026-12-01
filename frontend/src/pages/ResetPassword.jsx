import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ new_password: '', confirm_password: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.new_password.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }
    if (form.new_password !== form.confirm_password) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post(`/auth/reset-password/${token}`, {
        new_password: form.new_password,
      });
      setSuccess(res.data.message);
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <img src="/logo.png" alt="Meowvement" className="auth-logo" />
        <div className="auth-header">
          <h2>Set New Password</h2>
          <p className="muted">Choose a strong password for your Meowvement account</p>
        </div>

        {error && <p className="error">{error}</p>}
        {success && (
          <p
            style={{
              background: '#E8F7EE',
              color: '#1E6F43',
              border: '1px solid #B7E4C7',
              padding: '10px 12px',
              borderRadius: 10,
              fontSize: 13.5,
              margin: 0,
            }}
          >
            {success}
          </p>
        )}

        <label className="auth-field">
          <span>New Password (min 8 characters)</span>
          <input
            name="new_password"
            type="password"
            placeholder="••••••••"
            value={form.new_password}
            onChange={handleChange}
            required
          />
        </label>

        <label className="auth-field">
          <span>Confirm New Password</span>
          <input
            name="confirm_password"
            type="password"
            placeholder="••••••••"
            value={form.confirm_password}
            onChange={handleChange}
            required
          />
        </label>

        <button type="submit" disabled={loading || Boolean(success)}>
          {loading ? 'Saving...' : 'Update password'}
        </button>

        <p className="auth-foot">
          Need a new link? <Link to="/forgot-password">Request another email</Link>
        </p>
      </form>
    </div>
  );
}