import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import LocationPicker, { splitLocation, joinLocation } from '../components/LocationPicker';

const CONDITION_TAGS = [
  'Injured / limping',
  'Visible wounds / sick',
  'Skinny / hungry',
  'Healthy appearance',
  'Nursing mother',
  'Near busy road',
];

const APPEARANCE_TAGS = [
  'Kitten',
  'Adult cat',
  'Black / dark coat',
  'White / cream',
  'Orange / tabby',
  'Calico / tortoiseshell',
  'Bicolor (patched)',
  'Wearing a collar',
];

const BEHAVIOR_TAGS = [
  'Friendly / approachable',
  'Shy / scared',
  'Hiding in tight spot',
  'Stays in same area',
];

export default function ReportStray() {
  const navigate = useNavigate();
  const notesRef = useRef(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({ location: '', date_seen: '', looks_owned: '' });
  const [selectedTags, setSelectedTags] = useState([]);
  const [extraNotes, setExtraNotes] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!photo) {
      setPhotoPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  useEffect(() => {
    const el = notesRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(44, el.scrollHeight)}px`;
  }, [extraNotes]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleCancel = () => {
    navigate('/my-reports');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parts = [];
    if (selectedTags.length > 0) parts.push(selectedTags.join(', '));
    if (extraNotes.trim()) parts.push(`Notes: ${extraNotes.trim()}`);
    const description = parts.join(' — ');

    if (!description) {
      setError('Please select at least one checklist item or add a short note describing the cat.');
      return;
    }

    if (!photo) {
      setError('Please attach a photo of the stray cat so shelter staff can identify it.');
      return;
    }

    const data = new FormData();
    data.append('location', form.location);
    data.append('date_seen', form.date_seen);
    data.append('looks_owned', form.looks_owned);
    data.append('description', description);
    data.append('photo', photo);

    try {
      setSubmitting(true);
      await api.post('/stray-reports', data);
      navigate('/my-reports', {
        state: {
          submittedReport: {
            address: splitLocation(form.location).address,
            date_seen: form.date_seen,
            tags: [...selectedTags],
            preview: photoPreview,
          },
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const renderGroup = (title, items) => (
    <div className="check-group">
      <span className="preset-label">{title}</span>
      <div className="check-grid">
        {items.map((tag) => {
          const checked = selectedTags.includes(tag);
          return (
            <label key={tag} className={`check-tile ${checked ? 'checked' : ''}`}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleTag(tag)}
              />
              <span className="check-box" aria-hidden="true">{checked ? '✓' : ''}</span>
              <span className="check-text">{tag}</span>
            </label>
          );
        })}
      </div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Community Rescue</span>
          <h2>Report a Stray</h2>
          <p className="muted" style={{ margin: 0 }}>
            Pin the location on the map or use your GPS so shelter staff can locate the cat quickly.
          </p>
        </div>
        <button type="button" className="btn small secondary" onClick={handleCancel}>
          &larr; Back to My Reports
        </button>
      </div>

      <form className="cat-form" onSubmit={handleSubmit}>
        {error && <p className="error">{error}</p>}

        <label>
          Location (pin on map or edit landmark details below)
          <LocationPicker
            value={form.location}
            onChange={(loc) => setForm((prev) => ({ ...prev, location: loc }))}
          />
          <input
            name="location"
            placeholder="Pinned address will appear here (you can also add landmarks)"
            value={splitLocation(form.location).address}
            onChange={(e) => {
              const { coords } = splitLocation(form.location);
              setForm((prev) => ({ ...prev, location: joinLocation(e.target.value, coords) }));
            }}
            required
          />
        </label>

        <div className="form-grid two">
          <label>
            Date seen (required)
            <input
              type="date"
              name="date_seen"
              max={today}
              value={form.date_seen}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Does the cat look owned? (required)
            <select name="looks_owned" value={form.looks_owned} onChange={handleChange} required>
              <option value="" disabled>Select an option</option>
              <option value="not_sure">Not sure</option>
              <option value="no">No, it looks like a stray</option>
              <option value="yes">Yes, it may have an owner</option>
            </select>
          </label>
        </div>

        <div className="preset-box">
          <div className="check-header">
            <span className="review-label">Cat Condition &amp; Appearance Checklist</span>
            {selectedTags.length > 0 && (
              <span className="check-count">{selectedTags.length} selected</span>
            )}
          </div>
          {renderGroup('Condition & Urgency', CONDITION_TAGS)}
          {renderGroup('Size, Coat & Collar', APPEARANCE_TAGS)}
          {renderGroup('Behavior', BEHAVIOR_TAGS)}
        </div>

        <label>
          Additional landmark or behavior notes (optional)
          <textarea
            ref={notesRef}
            className="auto-grow-notes"
            rows={1}
            placeholder="e.g., Sleeping under the blue tricycle near the sari-sari store..."
            value={extraNotes}
            onChange={(e) => setExtraNotes(e.target.value)}
          />
        </label>

        <div className="cat-upload-row">
          {photoPreview ? (
            <img
              src={photoPreview}
              alt="Stray cat preview"
              className="cat-upload-preview"
              onClick={() => fileInputRef.current?.click()}
              style={{ cursor: 'pointer' }}
            />
          ) : (
            <div
              className="cat-upload-placeholder"
              onClick={() => fileInputRef.current?.click()}
              style={{ cursor: 'pointer' }}
            >
              No Photo
            </div>
          )}
          <div className="cat-upload-info">
            <span className="review-label">Photo of the Cat (required)</span>
            <p className="muted" style={{ margin: '2px 0 8px', fontSize: 12.5 }}>
              JPG, PNG, or WEBP up to 2 MB. Helps rescue volunteers identify the cat immediately.
            </p>
            <label className="btn small secondary file-pick-btn">
              {photoPreview ? 'Change Photo' : 'Choose Photo'}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => setPhoto(e.target.files?.[0] || null)}
                hidden
              />
            </label>
          </div>
        </div>

        <div className="form-row">
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Submitting report...' : 'Submit report'}
          </button>
          <button type="button" className="btn secondary" onClick={handleCancel}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}