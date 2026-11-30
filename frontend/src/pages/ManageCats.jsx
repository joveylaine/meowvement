import { useEffect, useMemo, useState } from 'react';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';
import EmptyState from '../components/EmptyState';

const STATUSES = ['Rescued', 'In Shelter', 'Available', 'Pending', 'Adopted', 'Returned', 'Claimed'];
const QUICK_TABS = ['All', 'Available', 'In Shelter', 'Rescued', 'Pending', 'Adopted'];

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

const statusBadgeClass = (s) => `badge status-${(s || '').replace(/\s+/g, '-').toLowerCase()}`;

export default function ManageCats() {
  const { confirm, notify } = useDialog();
  const [cats, setCats] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [loading, setLoading] = useState(true);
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

  const loadCats = async () => {
    try {
      setLoading(true);
      setListError('');
      const res = await api.get('/cats');
      setCats(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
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

  const statusCounts = useMemo(() => {
    const counts = { All: cats.length };
    STATUSES.forEach((s) => {
      counts[s] = cats.filter((c) => c.status === s).length;
    });
    return counts;
  }, [cats]);

  const filteredCats = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return cats.filter((c) => {
      if (filters.status && c.status !== filters.status) return false;
      if (filters.breed && String(c.breed_id) !== String(filters.breed)) return false;
      if (filters.gender && c.gender !== filters.gender) return false;
      if (q) {
        const haystack = `${c.name} ${c.color || ''} ${c.breed || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [cats, filters]);

  const hasActiveFilters = Boolean(filters.search || filters.breed || filters.gender || filters.status);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const resetFilters = () => setFilters({ search: '', breed: '', gender: '', status: '' });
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
    const matchedColor = COLORS.find((c) => c.toLowerCase() === (cat.color || '').toLowerCase()) || cat.color || '';
    const matchedAge = AGES.includes(cat.age) ? cat.age : (cat.age || '');
    setForm({
      name: cat.name,
      breed_id: cat.breed_id || '',
      gender: cat.gender,
      age: matchedAge,
      color: matchedColor,
      description: cat.description || '',
      vaccinated: String(cat.vaccinated),
      neutered: String(cat.neutered),
      status: cat.status,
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

      {/* Quick Status Tabs */}
      <div className="status-tab-row" role="tablist" aria-label="Filter cats by status">
        {QUICK_TABS.map((tab) => {
          const isActive = (tab === 'All' && !filters.status) || filters.status === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`status-tab-pill ${isActive ? 'active' : ''}`}
              onClick={(e) => {
                setFilters({ ...filters, status: tab === 'All' ? '' : tab });
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
            >
              <span>{tab}</span>
              <span className="status-tab-count">{statusCounts[tab] ?? 0}</span>
            </button>
          );
        })}
      </div>

      {/* Live Search & Attribute Filters */}
      <div className="filter-bar">
        <input
          name="search"
          placeholder="Search cat name, color, or breed..."
          value={filters.search}
          onChange={handleFilter}
        />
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
        <select name="status" value={filters.status} onChange={handleFilter} style={{ gridColumn: '1 / -1' }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        {hasActiveFilters && (
          <button type="button" className="secondary" onClick={resetFilters}>
            Clear Filters
          </button>
        )}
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

      {/* Add / Edit Cat Modal */}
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
                  {form.age && !AGES.includes(form.age) && <option value={form.age}>{form.age}</option>}
                  {AGES.map((a) => <option key={a}>{a}</option>)}
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label" htmlFor="cat-color">Coat Color</label>
                <select id="cat-color" className="review-select" name="color" value={form.color} onChange={handleForm} required>
                  <option value="" disabled>Select color</option>
                  {form.color && !COLORS.includes(form.color) && <option value={form.color}>{form.color}</option>}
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

      {listError && <p className="error">{listError}</p>}

      {loading ? (
        <p className="muted">Loading shelter cats...</p>
      ) : filteredCats.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No matching cats' : 'No cats in shelter yet'}
          subtitle={
            hasActiveFilters
              ? 'Try clearing or adjusting your active search and filters.'
              : 'Click "+ Add Cat" above to register your first rescued feline.'
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="table-wrap desktop-only-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Name &amp; Coat</th>
                  <th>Breed</th>
                  <th>Gender</th>
                  <th>Age</th>
                  <th>Medical</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCats.map((c) => (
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
                    <td>
                      <strong style={{ display: 'block', textTransform: 'capitalize' }}>{c.name}</strong>
                      <span className="muted" style={{ fontSize: 12 }}>{c.color || 'Unknown coat'}</span>
                    </td>
                    <td>{c.breed || '-'}</td>
                    <td>{c.gender}</td>
                    <td className="nowrap">{c.age ? c.age.split(' (')[0] : '-'}</td>
                    <td>
                      <div className="med-tag-row">
                        <span className={`med-tag ${c.vaccinated ? 'yes' : 'no'}`}>
                          {c.vaccinated ? '✓ Vax' : 'No Vax'}
                        </span>
                        <span className={`med-tag ${c.neutered ? 'yes' : 'no'}`}>
                          {c.neutered ? '✓ Fixed' : 'Unfixed'}
                        </span>
                      </div>
                    </td>
                    <td><span className={statusBadgeClass(c.status)}>{c.status}</span></td>
                    <td className="nowrap">
                      <button className="btn small" onClick={() => openEdit(c)}>Edit</button>{' '}
                      <button className="btn small danger" onClick={() => handleDelete(c)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (<= 768px) */}
          <div className="mobile-report-cards">
            {filteredCats.map((c) => (
              <article key={c.id} className="m-report-card">
                <div className="m-report-head">
                  {c.photo ? (
                    <button
                      type="button"
                      className="thumb-btn"
                      onClick={() => setPreviewCat(c)}
                      title="Tap to enlarge photo"
                    >
                      <img className="m-report-thumb" src={UPLOADS_URL + c.photo} alt={c.name} />
                    </button>
                  ) : (
                    <div className="m-report-thumb m-report-no-photo">No Photo</div>
                  )}

                  <div className="m-report-title-col">
                    <div className="m-report-top-line">
                      <span className="m-report-id">#{c.id}</span>
                      <span className={statusBadgeClass(c.status)}>{c.status}</span>
                    </div>
                    <h4 className="m-report-address" style={{ textTransform: 'capitalize' }}>
                      {c.name}
                    </h4>
                    <div className="m-report-sub">
                      {c.color || 'Unknown coat'} &bull; {c.gender}
                      {c.age ? ` • ${c.age.split(' (')[0]}` : ''}
                    </div>
                  </div>
                </div>

                <div className="m-report-meta">
                  <div className="m-report-row">
                    <span className="m-report-label">Breed</span>
                    <span className="m-report-val">{c.breed || 'Mixed / Unknown'}</span>
                  </div>
                  <div className="m-report-row">
                    <span className="m-report-label">Medical</span>
                    <span className="m-report-val">
                      <span className="med-tag-row">
                        <span className={`med-tag ${c.vaccinated ? 'yes' : 'no'}`}>
                          {c.vaccinated ? '✓ Vax' : 'No Vax'}
                        </span>
                        <span className={`med-tag ${c.neutered ? 'yes' : 'no'}`}>
                          {c.neutered ? '✓ Fixed' : 'Unfixed'}
                        </span>
                      </span>
                    </span>
                  </div>
                  {c.description && (
                    <div className="m-report-row">
                      <span className="m-report-label">About</span>
                      <span className="m-report-val">{c.description}</span>
                    </div>
                  )}
                </div>

                <div className="m-report-actions">
                  <button type="button" className="btn small" onClick={() => openEdit(c)}>
                    Edit
                  </button>
                  <button type="button" className="btn small danger" onClick={() => handleDelete(c)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}