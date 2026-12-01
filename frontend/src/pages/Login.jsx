import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', form);
      login(res.data.token, res.data.user);
      navigate('/dashboard');
    } catch (err) {
      if (err.response?.data?.needsVerification) {
        navigate('/verify-otp', { state: { email: err.response.data.email || form.email } });
        return;
      }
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
          <h2>Welcome Back</h2>
          <p className="muted">Sign in to Meowvement Cat Rescue &amp; Adoption</p>
        </div>

        {error && <p className="error">{error}</p>}

        <label className="auth-field">
          <span>Email</span>
          <input name="email" type="email" placeholder="you@example.com" value={form.email} onChange={handleChange} required />
        </label>

        <label className="auth-field">
          <span>Password</span>
          <input name="password" type="password" placeholder="••••••••" value={form.password} onChange={handleChange} required />
        </label>

        <div style={{ textAlign: 'right', marginTop: -4, marginBottom: 4 }}>
          <Link to="/forgot-password" style={{ fontSize: 13 }}>
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Log in'}</button>

        <p className="auth-foot">No account yet? <Link to="/register">Register</Link></p>
        <p className="auth-terms">
          <Link to="/terms">Terms, Conditions &amp; Development Agreement</Link>
        </p>
      </form>
    </div>
  );
}