import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSuccess(res.data.message);
      setEmail('');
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
          <h2>Forgot Password</h2>
          <p className="muted">Enter your registered email and we&apos;ll send a reset link</p>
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
          <span>Registered Email</span>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? 'Sending link...' : 'Send reset link'}
        </button>

        <p className="auth-foot">
          Remembered your password? <Link to="/login">Back to Log in</Link>
        </p>
      </form>
    </div>
  );
}