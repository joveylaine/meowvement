import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import CatAvatar, {
  CAT_AVATARS,
  getSavedCatAvatar,
  saveCatAvatar,
} from '../components/CatAvatar';

export default function Profile() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [savedAvatar, setSavedAvatar] = useState('initials');
  const [selectedAvatar, setSelectedAvatar] = useState('initials');
  const [form, setForm] = useState({ full_name: '', contact_number: '', address: '' });
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm: '' });
  const [error, setError] = useState('');
  const [pwError, setPwError] = useState('');
  const [successModal, setSuccessModal] = useState(null);

  useEffect(() => {
    api.get('/users/me')
      .then((res) => {
        const uid = res.data.id || user?.id;
        const resolvedAvatar = res.data.avatar_id || getSavedCatAvatar(uid);
        setProfile(res.data);
        setSavedAvatar(resolvedAvatar);
        setSelectedAvatar(resolvedAvatar);
        saveCatAvatar(uid, resolvedAvatar);
        setForm({
          full_name: res.data.full_name,
          contact_number: res.data.contact_number || '',
          address: res.data.address || '',
        });
      })
      .catch((err) => setError(err.response?.data?.message || err.message));
  }, [user?.id]);

  useEffect(() => {
    if (!successModal) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') setSuccessModal(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [successModal]);

  const handleAvatarSelect = (avatarId) => {
    setSelectedAvatar(avatarId);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handlePw = (e) => setPw({ ...pw, [e.target.name]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const uid = profile?.id || user?.id;
      const [res] = await Promise.all([
        api.put('/users/me', { ...form, avatar_id: selectedAvatar }),
        api.patch('/users/me/avatar', { avatar_id: selectedAvatar }),
      ]);
      saveCatAvatar(uid, selectedAvatar);
      setSavedAvatar(selectedAvatar);
      updateUser({ full_name: res.data.full_name, avatar_id: selectedAvatar });
      setSuccessModal({
        eyebrow: 'Account Updated',
        title: 'Profile Details Saved',
        message: 'Your personal details and profile picture have been saved to your Meowvement account.',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwError('');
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
      setSuccessModal({
        eyebrow: 'Security Updated',
        title: 'Password Changed',
        message: 'Your account password has been updated. Use your new password the next time you log in.',
      });
    } catch (err) {
      setPwError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleForgotPasswordRedirect = () => {
    navigate('/forgot-password', { state: { email: profile?.email || '' } });
  };

  if (!profile) return error ? <p className="error">{error}</p> : <p className="muted">Loading...</p>;

  const activeAvatarObj = CAT_AVATARS.find((a) => a.id === selectedAvatar) || CAT_AVATARS[0];
  const hasUnsavedAvatar = selectedAvatar !== savedAvatar;

  return (
    <div style={{ maxWidth: 960 }}>
      {/* Centered Success Pop-up Modal */}
      {successModal && (
        <div
          className="modal-backdrop"
          onClick={() => setSuccessModal(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-modal-title"
        >
          <div className="mv-dialog" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="mv-dialog-close"
              onClick={() => setSuccessModal(null)}
              aria-label="Close pop-up"
            >
              &times;
            </button>

            <div className="mv-dialog-top">
              <div className="mv-dialog-cat">
                <CatAvatar
                  avatarId={savedAvatar}
                  name={form.full_name || profile.full_name}
                  size={40}
                />
              </div>
              <div className="mv-dialog-heading">
                <span className="mv-dialog-eyebrow">{successModal.eyebrow}</span>
                <h3 id="profile-modal-title">{successModal.title}</h3>
              </div>
            </div>

            <div className="mv-dialog-body">{successModal.message}</div>

            <div className="mv-dialog-actions">
              <button
                type="button"
                className="btn"
                onClick={() => setSuccessModal(null)}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Account Settings</span>
          <h2>Profile</h2>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            {profile.role === 'admin' ? 'Shelter Admin \u00B7 ' : ''}Member since {profile.member_since}
          </p>
        </div>
      </div>

      {/* Top Banner Card: Profile Picture Selector */}
      <div
        className="cat-form"
        style={{ margin: '0 0 18px', maxWidth: 'none', padding: '18px 22px' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            paddingBottom: 12,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div
            style={{
              padding: 3,
              borderRadius: '50%',
              border: '2px solid var(--gold)',
              background: 'var(--white)',
              flexShrink: 0,
            }}
          >
            <CatAvatar
              avatarId={selectedAvatar}
              name={form.full_name || profile.full_name}
              size={52}
            />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Profile Picture</h3>
            <p className="muted" style={{ margin: '2px 0 0', fontSize: 13 }}>
              Selected: <strong>{activeAvatarObj.label}</strong> &mdash;{' '}
              {hasUnsavedAvatar
                ? 'click "Save changes" below to apply your new avatar'
                : 'choose a cat avatar for your account'}
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))',
            gap: 10,
          }}
        >
          {CAT_AVATARS.map((cat) => {
            const isSelected = selectedAvatar === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleAvatarSelect(cat.id)}
                aria-pressed={isSelected}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 6px',
                  borderRadius: 12,
                  border: isSelected ? '2px solid var(--gold-dark)' : '1px solid var(--border)',
                  background: isSelected ? '#FFF4DC' : 'var(--page-bg)',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease, background 0.15s ease',
                  boxShadow: isSelected ? '0 3px 10px rgba(232, 169, 58, 0.22)' : 'none',
                }}
              >
                <CatAvatar
                  avatarId={cat.id}
                  name={form.full_name || profile.full_name}
                  size={44}
                />
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: isSelected ? 700 : 600,
                    color: 'var(--black)',
                    textAlign: 'center',
                    lineHeight: 1.2,
                  }}
                >
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Row: Side-by-Side Cards Aligned at Top */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
          gap: 18,
          alignItems: 'start',
        }}
      >
        {/* Personal Details Form */}
        <form
          className="cat-form"
          style={{ margin: 0, maxWidth: 'none', padding: '18px 22px' }}
          onSubmit={saveProfile}
        >
          <h3 style={{ margin: 0 }}>My details</h3>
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

        {/* Password Form */}
        <form
          className="cat-form"
          style={{ margin: 0, maxWidth: 'none', padding: '18px 22px' }}
          onSubmit={savePassword}
        >
          <h3 style={{ margin: 0 }}>Change password</h3>
          {pwError && <p className="error">{pwError}</p>}
          <label>
            Current password
            <input
              type="password"
              name="current_password"
              autoComplete="current-password"
              value={pw.current_password}
              onChange={handlePw}
              required
            />
          </label>
          <label>
            New password (min 8 characters)
            <input
              type="password"
              name="new_password"
              autoComplete="new-password"
              value={pw.new_password}
              onChange={handlePw}
              required
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              name="confirm"
              autoComplete="new-password"
              value={pw.confirm}
              onChange={handlePw}
              required
            />
          </label>
          <div
            className="form-row"
            style={{ justifyContent: 'space-between', alignItems: 'center' }}
          >
            <button type="submit" className="btn">Change password</button>
            <button
              type="button"
              onClick={handleForgotPasswordRedirect}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                fontSize: 13,
                color: 'var(--gold-dark)',
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              Forgot current password?
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}