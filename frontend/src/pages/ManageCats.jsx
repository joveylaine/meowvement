import { useEffect, useState } from 'react';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';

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

export default function ManageCats() {
  const { confirm, notify } = useDialog();
  const [cats, setCats] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [filters, setFilters] = useState({ search: '', breed: '', gender: '', status: '' });
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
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
      if (editingId) await api.put(`/cats/${editingId}`, data);
      else await api.post('/cats', data);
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

  return (
    <div>
      <div className="page-header">
        <h2>Manage Cats</h2>
        <button className="btn" onClick={openAdd}>+ Add Cat</button>
      </div>

      {showForm && (
        <form className="cat-form" onSubmit={handleSubmit}>
          <h3>{editingId ? 'Edit Cat' : 'Add Cat'}</h3>
          {error && <p className="error">{error}</p>}

          <div className="form-grid">
            <input name="name" placeholder="Cat name" value={form.name} onChange={handleForm} required />
            <select name="breed_id" value={form.breed_id} onChange={handleForm} required>
              <option value="" disabled>Select breed</option>
              {breeds.map((b) => <option key={b.id} value={b.id}>{b.breed_name}</option>)}
            </select>
            <select name="gender" value={form.gender} onChange={handleForm}>
              <option>Male</option>
              <option>Female</option>
              <option>Unknown</option>
            </select>
            <select name="age" value={form.age} onChange={handleForm} required>
              <option value="" disabled>Select age group</option>
              {AGES.map((a) => <option key={a}>{a}</option>)}
            </select>
            <select name="color" value={form.color} onChange={handleForm} required>
              <option value="" disabled>Select color</option>
              {COLORS.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select name="status" value={form.status} onChange={handleForm}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>

          <textarea name="description" placeholder="Description (required)" value={form.description} onChange={handleForm} rows="3" required />

          <div className="form-row">
            <label>
              <input type="checkbox" checked={form.vaccinated === '1'}
                onChange={(e) => setForm({ ...form, vaccinated: e.target.checked ? '1' : '0' })} />
              {' '}Vaccinated
            </label>
            <label>
              <input type="checkbox" checked={form.neutered === '1'}
                onChange={(e) => setForm({ ...form, neutered: e.target.checked ? '1' : '0' })} />
              {' '}Spayed / Neutered
            </label>
            <label>
              Photo {existingPhoto ? '(leave empty to keep the current one)' : '(required)'}, JPG, PNG, WEBP, max 2 MB{' '}
              <input type="file" accept="image/*" required={!existingPhoto} onChange={(e) => setPhoto(e.target.files[0])} />
            </label>
          </div>

          <div className="form-row">
            <button type="submit" className="btn">{editingId ? 'Save changes' : 'Add cat'}</button>
            <button type="button" className="btn secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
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

      <table className="data-table">
        <thead>
          <tr>
            <th>Photo</th><th>Name</th><th>Breed</th><th>Gender</th><th>Age</th>
            <th>Vaccinated</th><th>Neutered</th><th>Status</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {cats.length === 0 ? (
            <tr><td colSpan="9">No cats found</td></tr>
          ) : (
            cats.map((c) => (
              <tr key={c.id}>
                <td>{c.photo ? <img className="thumb" src={UPLOADS_URL + c.photo} alt={c.name} /> : '-'}</td>
                <td>{c.name}</td>
                <td>{c.breed || '-'}</td>
                <td>{c.gender}</td>
                <td>{c.age ? c.age.split(' (')[0] : '-'}</td>
                <td>{c.vaccinated ? 'Yes' : 'No'}</td>
                <td>{c.neutered ? 'Yes' : 'No'}</td>
                <td><span className="badge">{c.status}</span></td>
                <td>
                  <button className="btn small" onClick={() => openEdit(c)}>Edit</button>{' '}
                  <button className="btn small danger" onClick={() => handleDelete(c)}>Delete</button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}