import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { validateMobileNumber } from '../utils/validatePhone';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '', email: '', password: '', contact_number: '', address: '',
  });
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const phoneCheck = validateMobileNumber(form.contact_number);
    if (!phoneCheck.valid) {
      setError(phoneCheck.message);
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/register', { ...form, agreed });
      navigate('/verify-otp', {
        state: { email: res.data.email || form.email.trim(), fullName: form.full_name.trim() },
      });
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
          <h2>Create an account</h2>
          <p className="muted">Join Meowvement Cat Rescue &amp; Adoption</p>
        </div>

        {error && <p className="error">{error}</p>}

        <input
          name="full_name"
          placeholder="Full name"
          value={form.full_name}
          onChange={handleChange}
          required
        />
        <input
          name="email"
          type="email"
          placeholder="Email (for 6-digit verification)"
          value={form.email}
          onChange={handleChange}
          required
        />
        <input
          name="password"
          type="password"
          placeholder="Password (min 8 characters)"
          value={form.password}
          onChange={handleChange}
          required
        />
        <input
          name="contact_number"
          type="tel"
          placeholder="Mobile number (e.g., 09XXXXXXXXX or +XXXXXXXXXXX)"
          value={form.contact_number}
          onChange={handleChange}
          required
        />
        <input
          name="address"
          placeholder="Address"
          value={form.address}
          onChange={handleChange}
        />
        <label className="checkbox">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            I agree to the{' '}
            <Link to="/terms" target="_blank">Terms and Conditions</Link>
          </span>
        </label>
        <button type="submit" disabled={!agreed || loading}>
          {loading ? 'Sending verification code...' : 'Register'}
        </button>
        <p className="auth-foot">Already have an account? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  );
}