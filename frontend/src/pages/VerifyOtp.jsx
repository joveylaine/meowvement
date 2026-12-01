import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api';
import SuccessDialog from '../components/SuccessDialog';

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [successDialog, setSuccessDialog] = useState(null);

  const handleOtpChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(digits);
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (otp.length !== 6) {
      setError('Please enter the 6-digit code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/verify-otp', { email, otp });
      setSuccessDialog({
        eyebrow: 'Welcome to Meowvement',
        title: 'Account Verified & Created',
        message: 'Your email has been verified! You can now log in to report strays and adopt rescued cats.',
        buttonText: 'Go to Log in',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setError('Enter your registered email first so we can resend the code.');
      return;
    }
    setError('');
    setInfo('');
    setResending(true);
    try {
      const res = await api.post('/auth/resend-otp', { email });
      setInfo(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend code');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page">
      <SuccessDialog
        dialog={successDialog}
        onClose={() => {
          setSuccessDialog(null);
          navigate('/login');
        }}
        userName={location.state?.fullName || 'Meowvement'}
      />

      <form className="auth-card" onSubmit={handleVerify}>
        <img src="/logo.png" alt="Meowvement" className="auth-logo" />
        <div className="auth-header">
          <h2>Verify Your Email</h2>
          <p className="muted">Enter the 6-digit code sent to your inbox</p>
        </div>

        {error && <p className="error">{error}</p>}
        {info && (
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
            {info}
          </p>
        )}

        <label className="auth-field">
          <span>Email Address</span>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label className="auth-field">
          <span>6-Digit Verification Code</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            value={otp}
            onChange={handleOtpChange}
            style={{
              textAlign: 'center',
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 8,
            }}
            required
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? 'Verifying...' : 'Verify Account'}
        </button>

        <p className="auth-foot">
          Didn&apos;t get the code?{' '}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'var(--gold-dark)',
              textDecoration: 'underline',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            {resending ? 'Sending...' : 'Resend OTP'}
          </button>
        </p>
        <p className="auth-terms">
          <Link to="/login">Back to Log in</Link>
        </p>
      </form>
    </div>
  );
}