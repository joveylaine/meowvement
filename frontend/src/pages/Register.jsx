import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { validateMobileNumber } from '../utils/validatePhone';
import { TermsContent } from './Terms';

export default function Register() {
  const navigate = useNavigate();
  const termsScrollRef = useRef(null);

  const [form, setForm] = useState({
    full_name: '', email: '', password: '', contact_number: '', address: '',
  });
  const [agreed, setAgreed] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [canAgree, setCanAgree] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const openTermsModal = () => {
    setCanAgree(agreed);
    setShowTerms(true);
  };

  const handleTermsScroll = () => {
    const el = termsScrollRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
      setCanAgree(true);
    }
  };

  useEffect(() => {
    if (!showTerms) return undefined;

    const el = termsScrollRef.current;
    if (el && el.scrollHeight <= el.clientHeight + 12) {
      setCanAgree(true);
    }

    const handleKey = (e) => {
      if (e.key === 'Escape') setShowTerms(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showTerms]);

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
      {/* In-Page Terms & Conditions Modal */}
      {showTerms && (
        <div
          className="modal-backdrop"
          onClick={() => setShowTerms(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="register-terms-title"
        >
          <div
            className="review-modal"
            style={{
              maxWidth: 680,
              width: '92vw',
              maxHeight: '86vh',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lightbox-head">
              <div>
                <span className="dash-eyebrow" style={{ marginBottom: 2 }}>
                  Please Read Before Registering
                </span>
                <h3 id="register-terms-title" style={{ margin: 0, fontSize: 19 }}>
                  Terms and Conditions
                </h3>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setShowTerms(false)}
                aria-label="Close terms and conditions"
              >
                &times;
              </button>
            </div>

            <div
              ref={termsScrollRef}
              onScroll={handleTermsScroll}
              className="terms-card"
              style={{
                overflowY: 'auto',
                maxHeight: '56vh',
                padding: '16px 20px',
                margin: 0,
                boxShadow: 'none',
                border: '1px solid #E5D4B3',
                borderRadius: 12,
                textAlign: 'left',
              }}
            >
              <TermsContent />
            </div>

            <div
              className="review-modal-actions"
              style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}
            >
              <span className="muted" style={{ fontSize: 12 }}>
                {canAgree
                  ? 'You have reached the end of the agreement.'
                  : 'Scroll down to the bottom to enable "I Agree".'}
              </span>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => {
                    setAgreed(false);
                    setShowTerms(false);
                  }}
                >
                  Decline
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!canAgree}
                  onClick={() => {
                    setAgreed(true);
                    setShowTerms(false);
                  }}
                >
                  I Agree
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => {
              if (e.target.checked) {
                openTermsModal();
              } else {
                setAgreed(false);
              }
            }}
          />
          <span>
            I agree to the{' '}
            <button
              type="button"
              onClick={openTermsModal}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                font: 'inherit',
                fontWeight: 600,
                textDecoration: 'underline',
                cursor: 'pointer',
                color: 'inherit',
              }}
            >
              Terms and Conditions
            </button>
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