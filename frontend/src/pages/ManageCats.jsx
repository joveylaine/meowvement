import { useEffect, useState } from 'react';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';
import EmptyState from '../components/EmptyState';

const STATUSES = ['Rescued', 'In Shelter', 'Available', 'Pending', 'Adopted', 'Returned', 'Claimed'];
const emptyForm = {
  name: '', breed_id: '', gender: 'Unknown', age: '', color: '',
  description: '', vaccinated: '0', neutered: '0', status: 'Rescued',
};
const COLORS = [
  'Black', 'White', 'Gray', 'Orange', 'Cream', 'Brown', 'Calico',
  'Tortoiseshell', 'Tabby', 'Black and White', 'Gray and White', 'Orange and White', 'Other',
];
const AGES = [
  'Kitten (under 6 months)', 'Young (6 months to 1 year)',
  'Adult (1 to 7 years)', 'Senior (over 7 years)',
];
const DESC_PRESETS = [
  { label: 'Playful & affectionate', text: 'Playful, affectionate, and loves gentle head scratches.' },
  { label: 'Calm & shy at first', text: 'Calm and slightly shy at first, warms up quickly in a quiet home.' },
  { label: 'Good with other cats', text: 'Friendly and gets along well with other cats.' },
  { label: 'Litter-trained & healthy', text: 'Litter-trained, healthy appetite, and ready for a loving indoor home.' },
];

export default function ManageCats() {
  const { confirm, notify } = useDialog();
  const [cats, setCats] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [filters, setFilters] = useState({ search: '', breed: '', gender: '', status: '' });
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [previewCat, setPreviewCat] = useState(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [existingPhoto, setExistingPhoto] = useState('');

  const loadCats = async (f = filters) => {
    try {
      setListError('');
      const res = await api.get('/cats', { params: f });
      setCats(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    loadCats();
    api.get('/breeds').then((res) => setBreeds(res.data));
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (previewCat) setPreviewCat(null);
        else setShowForm(false);
      }
    };
    if (previewCat || showForm) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewCat, showForm]);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview('');
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const resetFilters = () => {
    const empty = { search: '', breed: '', gender: '', status: '' };
    setFilters(empty);
    loadCats(empty);
  };

  const handleForm = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const openAdd = () => {
    setForm(emptyForm);
    setPhoto(null);
    setExistingPhoto('');
    setEditingId(null);
    setError('');
    setShowForm(true);
  };

  const openEdit = (cat) => {
    const matchedColor = COLORS.find((c) => c.toLowerCase() === (cat.color || '').toLowerCase()) || '';
    const matchedAge = AGES.includes(cat.age) ? cat.age : '';
    setForm({
      name: cat.name, breed_id: cat.breed_id || '', gender: cat.gender,
      age: matchedAge, color: matchedColor, description: cat.description || '',
      vaccinated: String(cat.vaccinated), neutered: String(cat.neutered), status: cat.status,
    });
    setPhoto(null);
    setExistingPhoto(cat.photo || '');
    setEditingId(cat.id);
    setError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    if (photo) data.append('photo', photo);

    try {
      if (editingId) {
        await api.put(`/cats/${editingId}`, data);
        notify(`"${form.name}" updated.`);
      } else {
        await api.post('/cats', data);
        notify(`"${form.name}" added to shelter.`);
      }
      setShowForm(false);
      loadCats();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const handleDelete = async (cat) => {
    const ok = await confirm({
      title: 'Delete this cat?',
      message: `"${cat.name}" will be permanently removed. This cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/cats/${cat.id}`);
      notify(`"${cat.name}" was deleted.`);
      loadCats();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not delete', 'error');
    }
  };

  const activePhotoSrc = photoPreview || (existingPhoto ? UPLOADS_URL + existingPhoto : '');

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Shelter Operations</span>
          <h2>Manage Cats</h2>
        </div>
        <button className="btn" onClick={openAdd}>+ Add Cat</button>
      </div>

      {/* Enlarged Photo Lightbox */}
      {previewCat && previewCat.photo && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1050 }}
          onClick={() => setPreviewCat(null)}
          role="dialog"
          aria-modal="true"
          aria-label={previewCat.name}
        >
          <div className="lightbox-modal" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <strong>{previewCat.name}</strong>
                <p className="muted" style={{ margin: '2px 0 0' }}>
                  {previewCat.gender} &bull; {previewCat.color || 'Unknown color'} &bull; {previewCat.status}
                </p>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setPreviewCat(null)}
                aria-label="Close photo preview"
              >
                &times;
              </button>
            </div>
            <div className="lightbox-img-wrap">
              <img src={UPLOADS_URL + previewCat.photo} alt={previewCat.name} />
            </div>
            {previewCat.description && <p className="lightbox-desc">{previewCat.description}</p>}
          </div>
        </div>
      )}

      {/* User-Friendly Add / Edit Cat Modal */}
      {showForm && (
        <div
          className="modal-backdrop"
          onClick={() => setShowForm(false)}
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Cat' : 'Add Cat'}
        >
          <form className="review-modal cat-modal" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <span className="dash-eyebrow" style={{ marginBottom: 2 }}>
                  {editingId ? 'Update Profile' : 'New Shelter Resident'}
                </span>
                <h3 style={{ margin: 0, fontSize: 19 }}>
                  {editingId ? `Edit ${form.name || 'Cat'}` : 'Add Cat'}
                </h3>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setShowForm(false)}
                aria-label="Close cat form"
              >
                &times;
              </button>
            </div>

            {error && <p className="error">{error}</p>}

            {/* Photo Upload + Live Preview Row */}
            <div className="cat-upload-row">
              {activePhotoSrc ? (
                <img src={activePhotoSrc} alt="Cat preview" className="cat-upload-preview" />
              ) : (
                <div className="cat-upload-placeholder">No Photo</div>
              )}
              <div className="cat-upload-info">
                <span className="review-label">
                  Cat Photo {existingPhoto ? '(optional — keep or replace)' : '(required)'}
                </span>
                <p className="muted" style={{ margin: '2px 0 8px', fontSize: 12.5 }}>
                  JPG, PNG, or WEBP up to 2 MB. Clear face photos help cats get adopted faster.
                </p>
                <label className="btn small secondary file-pick-btn">
                  {activePhotoSrc ? 'Change Photo' : 'Choose Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    required={!existingPhoto}
                    onChange={(e) => setPhoto(e.target.files[0])}
                    hidden
                  />
                </label>
              </div>
            </div>

            {/* Labeled 2-Column Field Grid */}
            <div className="cat-modal-grid">
              <div className="review-field-group">
                <label className="review-label" htmlFor="cat-name">Cat Name</label>
                <input
                  id="cat-name"
                  className="review-input"
                  name="name"
                  placeholder="e.g., Mochi"
                  value={form.name}
                  onChange={handleForm}
                  required
                />
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="cat-status">Shelter Status</label>
                <select id="cat-status" className="review-select" name="status" value={form.status} onChange={handleForm}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="cat-gender">Gender</label>
                <select id="cat-gender" className="review-select" name="gender" value={form.gender} onChange={handleForm}>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Unknown</option>
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="cat-age">Age Group</label>
                <select id="cat-age" className="review-select" name="age" value={form.age} onChange={handleForm} required>
                  <option value="" disabled>Select age group</option>
                  {AGES.map((a) => <option key={a}>{a}</option>)}
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="cat-color">Coat Color</label>
                <select id="cat-color" className="review-select" name="color" value={form.color} onChange={handleForm} required>
                  <option value="" disabled>Select color</option>
                  {COLORS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="cat-breed">Breed / Coat Type (Internal)</label>
                <select id="cat-breed" className="review-select" name="breed_id" value={form.breed_id} onChange={handleForm} required>
                  <option value="" disabled>Select breed</option>
                  {breeds.map((b) => <option key={b.id} value={b.id}>{b.breed_name}</option>)}
                </select>
              </div>
            </div>

            {/* Medical Pill Toggles */}
            <div className="review-field-group">
              <span className="review-label">Medical Readiness</span>
              <div className="toggle-pill-row">
                <label className={`toggle-pill ${form.vaccinated === '1' ? 'checked' : ''}`}>
                  <input
                    type="checkbox"
                    checked={form.vaccinated === '1'}
                    onChange={(e) => setForm({ ...form, vaccinated: e.target.checked ? '1' : '0' })}
                  />
                  <span>{form.vaccinated === '1' ? '✓ Vaccinated' : 'Vaccinated'}</span>
                </label>

                <label className={`toggle-pill ${form.neutered === '1' ? 'checked' : ''}`}>
                  <input
                    type="checkbox"
                    checked={form.neutered === '1'}
                    onChange={(e) => setForm({ ...form, neutered: e.target.checked ? '1' : '0' })}
                  />
                  <span>{form.neutered === '1' ? '✓ Spayed / Neutered' : 'Spayed / Neutered'}</span>
                </label>
              </div>
            </div>

            {/* Quick Personality Chips + Locked Description */}
            <div className="preset-box">
              <span className="preset-label">Quick Personality Notes (tap to fill)</span>
              <div className="preset-chips">
                {DESC_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className={`preset-chip ${form.description === p.text ? 'active' : ''}`}
                    onClick={() => setForm({ ...form, description: p.text })}
                  >
                    + {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="review-field-group">
              <label className="review-label" htmlFor="cat-desc">About &amp; Personality (required)</label>
              <textarea
                id="cat-desc"
                className="review-textarea"
                name="description"
                placeholder="Describe temperament, favorite treats, or care notes..."
                value={form.description}
                onChange={handleForm}
                required
              />
            </div>

            <div className="review-modal-actions">
              <button type="button" className="btn secondary" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" className="btn">
                {editingId ? 'Save Changes' : 'Add Cat'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="filter-bar">
        <input name="search" placeholder="Search name or color" value={filters.search} onChange={handleFilter} />
        <select name="breed" value={filters.breed} onChange={handleFilter}>
          <option value="">All breeds</option>
          {breeds.map((b) => <option key={b.id} value={b.id}>{b.breed_name}</option>)}
        </select>
        <select name="gender" value={filters.gender} onChange={handleFilter}>
          <option value="">All genders</option>
          <option>Male</option>
          <option>Female</option>
          <option>Unknown</option>
        </select>
        <select name="status" value={filters.status} onChange={handleFilter}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => loadCats()}>Apply</button>
        <button className="secondary" onClick={resetFilters}>Reset</button>
      </div>

      {listError && <p className="error">{listError}</p>}

      {cats.length === 0 ? (
        <EmptyState
          title="No cats found"
          subtitle="Try adjusting your search filters or add a new cat to the shelter."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Photo</th><th>Name</th><th>Breed</th><th>Gender</th><th>Age</th>
                <th>Vaccinated</th><th>Neutered</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c.id}>
                  <td>
                    {c.photo ? (
                      <button
                        type="button"
                        className="thumb-btn"
                        onClick={() => setPreviewCat(c)}
                        title="Click to enlarge"
                      >
                        <img className="thumb" src={UPLOADS_URL + c.photo} alt={c.name} />
                      </button>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.breed || '-'}</td>
                  <td>{c.gender}</td>
                  <td className="nowrap">{c.age ? c.age.split(' (')[0] : '-'}</td>
                  <td>{c.vaccinated ? 'Yes' : 'No'}</td>
                  <td>{c.neutered ? 'Yes' : 'No'}</td>
                  <td><span className="badge">{c.status}</span></td>
                  <td>
                    <button className="btn small" onClick={() => openEdit(c)}>Edit</button>{' '}
                    <button className="btn small danger" onClick={() => handleDelete(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}