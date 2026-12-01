import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';

const HOME_TYPES = [
  'House - owned',
  'House - rented',
  'Apartment or condo - owned',
  'Apartment or condo - rented',
  'Dorm or boarding house',
];

const EXPERIENCE = [
  'First-time owner',
  'Had pets before',
  'Currently have pets',
];

const MOTIVATION_TAGS = [
  'Looking for an indoor companion',
  'Give a rescue cat a second chance',
  'Companion for my current pet',
  'Drawn to this cat’s personality',
];

const READINESS_TAGS = [
  'Safe, cat-proofed indoor space',
  'Ready for food, litter & vet care',
  'Whole household agrees to adopt',
  'Someone is home most of the day',
];

function resolvePhotoUrl(cat) {
  const raw = cat?.photo || cat?.photo_url || '';
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
    return raw;
  }
  const apiBase = import.meta.env.VITE_API_URL || api.defaults?.baseURL || '';
  const serverOrigin = apiBase.startsWith('http')
    ? apiBase.replace(/\/api\/?$/, '').replace(/\/$/, '')
    : 'http://localhost:5000';
  const cleanFile = raw.replace(/^\/?(uploads\/)?/, '');
  return `${serverOrigin}/uploads/${cleanFile}`;
}

export default function AdoptCat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notesRef = useRef(null);

  const [cat, setCat] = useState(null);
  const [loadingCat, setLoadingCat] = useState(true);
  const [form, setForm] = useState({
    home_type: '',
    pet_experience: '',
    contact_number: '',
  });
  const [selectedReasons, setSelectedReasons] = useState([]);
  const [extraNotes, setExtraNotes] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingCat(true);

    api
      .get(`/cats/${id}`)
      .then((res) => {
        if (!active) return;
        setCat(res.data?.cat || res.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load cat details.');
      })
      .finally(() => {
        if (active) setLoadingCat(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    const el = notesRef.current;
    if (!el) return;
    el.style.height = '42px';
    el.style.height = `${Math.max(42, el.scrollHeight)}px`;
  }, [extraNotes]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const toggleReason = (tag) => {
    setSelectedReasons((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleCancel = () => {
    navigate(`/cats/${id}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parts = [];
    if (selectedReasons.length > 0) parts.push(selectedReasons.join(', '));
    if (extraNotes.trim()) parts.push(`Notes: ${extraNotes.trim()}`);
    const reason = parts.join(' — ');

    if (!reason) {
      setError('Please select at least one reason or add a short note.');
      return;
    }

    if (!agreed) {
      setError('You must agree to the Adoption Agreement.');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/adoption-requests', {
        cat_id: Number(id),
        home_type: form.home_type,
        pet_experience: form.pet_experience,
        contact_number: form.contact_number.trim(),
        reason,
        agreed: true,
      });
      navigate('/my-requests');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit your adoption request.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderGroup = (title, items) => (
    <div className="check-group">
      <span className="preset-label">{title}</span>
      <div className="check-grid">
        {items.map((tag) => {
          const checked = selectedReasons.includes(tag);
          return (
            <label key={tag} className={`check-tile ${checked ? 'checked' : ''}`}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleReason(tag)}
              />
              <span className="check-box" aria-hidden="true">{checked ? '✓' : ''}</span>
              <span className="check-text">{tag}</span>
            </label>
          );
        })}
      </div>
    </div>
  );

  const isUnavailable = cat?.status && cat.status !== 'Available';
  const photoSrc = resolvePhotoUrl(cat);
  const subtitleParts = [
    cat?.breed || 'Mixed / Unknown',
    cat?.gender,
    cat?.age,
  ].filter(Boolean);

  return (
    <div className="adopt-page">
      <style>{`
        .adopt-cat-banner {
          display: flex;
          align-items: center;
          gap: 14px;
          background: #FFFDF8;
          border: 1.5px solid rgba(217, 138, 30, 0.28);
          border-radius: 16px;
          padding: 12px;
          margin-bottom: 16px;
          box-shadow: 0 4px 14px rgba(61, 44, 24, 0.06);
        }
        .adopt-cat-thumb {
          width: 84px;
          height: 84px;
          border-radius: 12px;
          object-fit: cover;
          flex-shrink: 0;
          background: #F6E6C8;
          border: 1px solid rgba(217, 138, 30, 0.25);
        }
        .adopt-cat-thumb-fallback {
          width: 84px;
          height: 84px;
          border-radius: 12px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #FFF3D6;
          color: #8C6229;
          font-size: 12px;
          font-weight: 700;
        }
        .adopt-cat-meta {
          min-width: 0;
          flex: 1;
        }
        .adopt-cat-meta h3 {
          margin: 0 0 4px;
          font-size: 18px;
          line-height: 1.2;
          color: #1E1C1A;
        }
        .adopt-cat-meta p {
          margin: 0;
          font-size: 13.5px;
          line-height: 1.45;
          color: #5C4B3B;
        }
        .cat-form textarea.auto-grow-notes {
          min-height: 42px;
          height: 42px;
          padding-top: 10px;
          padding-bottom: 10px;
          line-height: 1.4;
          overflow-y: hidden;
          resize: none;
        }
        .adopt-agreement-box {
          background: #FFF6E5;
          border: 1.5px solid rgba(217, 138, 30, 0.32);
          border-radius: 14px;
          padding: 14px 16px;
        }
        .adopt-agreement-box h4 {
          margin: 0 0 4px;
          font-size: 14.5px;
          color: #1E1C1A;
        }
        .adopt-agreement-intro {
          margin: 0 0 8px;
          font-size: 13px;
          color: #5C4B3B;
        }
        .adopt-agreement-list {
          margin: 0 0 12px;
          padding-left: 18px;
          font-size: 13px;
          line-height: 1.55;
          color: #3D3126;
        }
        .adopt-agreement-list li + li {
          margin-top: 4px;
        }
        .cat-form label.adopt-agree-check {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 10px;
          margin: 0;
          padding-top: 10px;
          border-top: 1px solid rgba(217, 138, 30, 0.24);
          font-size: 13.5px;
          font-weight: 600;
          color: #1E1C1A;
          cursor: pointer;
          user-select: none;
        }
        .cat-form label.adopt-agree-check input[type="checkbox"] {
          width: 18px;
          height: 18px;
          margin: 0;
          accent-color: #D98A1E;
          flex-shrink: 0;
          cursor: pointer;
        }
      `}</style>

      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Forever Home Application</span>
          <h2>Adoption Request</h2>
          <p className="muted" style={{ margin: 0 }}>
            Complete the short form below so our shelter team can review your home setup.
          </p>
        </div>
      </div>

      {loadingCat ? (
        <p className="muted">Loading cat profile...</p>
      ) : (
        cat && (
          <div className="adopt-cat-banner">
            {photoSrc ? (
              <img src={photoSrc} alt={cat.name} className="adopt-cat-thumb" />
            ) : (
              <div className="adopt-cat-thumb-fallback">No Photo</div>
            )}
            <div className="adopt-cat-meta">
              <h3>{cat.name}</h3>
              <p>{subtitleParts.join(' · ')}</p>
            </div>
          </div>
        )
      )}

      {isUnavailable ? (
        <div className="cat-form">
          <p className="error">
            {cat.name} is currently marked as <strong>{cat.status}</strong> and is not accepting new
            adoption requests.
          </p>
          <div className="form-row">
            <button type="button" className="btn secondary" onClick={() => navigate('/cats')}>
              Browse Available Cats
            </button>
          </div>
        </div>
      ) : (
        <form className="cat-form" onSubmit={handleSubmit}>
          {error && <p className="error">{error}</p>}

          <div className="form-grid two">
            <label>
              Home type (required)
              <select
                name="home_type"
                value={form.home_type}
                onChange={handleChange}
                required
              >
                <option value="" disabled>
                  Select your home type
                </option>
                {HOME_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Experience with pets (required)
              <select
                name="pet_experience"
                value={form.pet_experience}
                onChange={handleChange}
                required
              >
                <option value="" disabled>
                  Select your experience
                </option>
                {EXPERIENCE.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Contact number (required)
            <input
              type="tel"
              name="contact_number"
              placeholder="e.g. 09171234567"
              value={form.contact_number}
              onChange={handleChange}
              required
            />
          </label>

          <div className="preset-box">
            <div className="check-header">
              <span className="review-label">Why do you want to adopt this cat? (required)</span>
              {selectedReasons.length > 0 && (
                <span className="check-count">{selectedReasons.length} selected</span>
              )}
            </div>
            {renderGroup('Your Motivation', MOTIVATION_TAGS)}
            {renderGroup('Home & Care Readiness', READINESS_TAGS)}
          </div>

          <label>
            Additional notes about your home or daily routine (optional)
            <textarea
              ref={notesRef}
              className="auto-grow-notes"
              rows={1}
              placeholder="e.g., I work from home..."
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
            />
          </label>

          <div className="adopt-agreement-box">
            <h4>Adoption Agreement</h4>
            <p className="adopt-agreement-intro">By submitting this request, I promise to:</p>
            <ul className="adopt-agreement-list">
              <li>Provide proper food, shelter, and veterinary care, including vaccinations</li>
              <li>Never abandon, abuse, sell, or give away the cat</li>
              <li>Contact the shelter immediately if I can no longer care for the cat</li>
            </ul>

            <label className="adopt-agree-check">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
              />
              <span>I have read and agree to the Adoption Agreement</span>
            </label>
          </div>

          <div className="form-row">
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? 'Submitting request...' : 'Submit Adoption Request'}
            </button>
            <button type="button" className="btn secondary" onClick={handleCancel}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}