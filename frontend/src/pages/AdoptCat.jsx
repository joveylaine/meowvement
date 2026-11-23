import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';

const HOME_TYPES = [
  'House - owned', 'House - rented',
  'Apartment or condo - owned', 'Apartment or condo - rented',
  'Dorm or boarding house',
];
const EXPERIENCE = ['First-time owner', 'Had pets before', 'Currently have pets'];

export default function AdoptCat() {
  const { confirm, notify } = useDialog();
  const { id } = useParams();
  const navigate = useNavigate();
  const [cat, setCat] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState({ home_type: '', pet_experience: '', contact_number: '', reason: '' });
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/cats/${id}`)
      .then((res) => setCat(res.data))
      .catch((err) => setLoadError(err.response?.data?.message || 'Something went wrong'));
  }, [id]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/adoption-requests', { ...form, cat_id: Number(id), agreed });
      notify('Request sent! The shelter will review it.');
      navigate('/my-requests');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  if (loadError) return <div><p className="error">{loadError}</p><Link to="/cats">Back to cats</Link></div>;
  if (!cat) return <p>Loading...</p>;

  return (
    <div>
      <Link to={`/cats/${cat.id}`}>&larr; Back to {cat.name}</Link>
      <h2>Adoption Request</h2>

      <div className="cat-summary">
        {cat.photo ? <img src={UPLOADS_URL + cat.photo} alt={cat.name} /> : <div className="no-photo">No photo</div>}
        <div>
          <h3>{cat.name}</h3>
          <p>{cat.breed || 'Breed unknown'} &middot; {cat.gender}{cat.age ? ` &middot; ${cat.age}` : ''}</p>
        </div>
      </div>

      <form className="cat-form" onSubmit={handleSubmit}>
        {error && <p className="error">{error}</p>}

        <div className="form-grid two">
          <label>
            Home type (required)
            <select name="home_type" value={form.home_type} onChange={handleChange} required>
              <option value="" disabled>Select your home type</option>
              {HOME_TYPES.map((h) => <option key={h}>{h}</option>)}
            </select>
          </label>
          <label>
            Experience with pets (required)
            <select name="pet_experience" value={form.pet_experience} onChange={handleChange} required>
              <option value="" disabled>Select your experience</option>
              {EXPERIENCE.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
        </div>

        <label>
          Contact number (required)
          <input name="contact_number" placeholder="e.g. 09171234567" value={form.contact_number} onChange={handleChange} required />
        </label>

        <label>
          Why do you want to adopt this cat? (required)
          <textarea name="reason" rows="4" value={form.reason} onChange={handleChange} required />
        </label>

        <div className="agreement">
          <strong>Adoption Agreement</strong>
          <p>By submitting this request, I promise to:</p>
          <ul>
            <li>Provide proper food, shelter, and veterinary care, including vaccinations</li>
            <li>Never abandon, abuse, sell, or give away the cat</li>
            <li>Allow the shelter to follow up on the cat's welfare</li>
            <li>Return the cat to the shelter if I can no longer care for it</li>
          </ul>
          <p>I understand that the shelter decides whether to approve my request and may take the cat back if these terms are violated.</p>
        </div>

        <label className="checkbox-row">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>I agree to the Adoption Agreement and the <Link to="/terms" target="_blank">Terms and Conditions</Link></span>
        </label>

        <div className="form-row">
          <button type="submit" className="btn" disabled={!agreed}>Send request</button>
        </div>
      </form>
    </div>
  );
}