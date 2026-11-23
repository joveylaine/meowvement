import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';

export default function BrowseCats() {
  const { confirm, notify } = useDialog();
  const [cats, setCats] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [filters, setFilters] = useState({ search: '', breed: '', gender: '' });

  const loadCats = async (f = filters) => {
    const res = await api.get('/cats', { params: f });
    setCats(res.data);
  };

  useEffect(() => {
    loadCats();
    api.get('/breeds').then((res) => setBreeds(res.data));
  }, []);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const reset = () => {
    const empty = { search: '', breed: '', gender: '' };
    setFilters(empty);
    loadCats(empty);
  };

  return (
    <div>
      <h2>Browse Cats</h2>
      <p>These cats are looking for a home.</p>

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
        <button onClick={() => loadCats()}>Apply</button>
        <button className="secondary" onClick={reset}>Reset</button>
      </div>

      {cats.length === 0 ? (
        <p>No cats found.</p>
      ) : (
        <div className="cat-grid">
          {cats.map((c) => (
            <div className="cat-card" key={c.id}>
              {c.photo ? (
                <img src={UPLOADS_URL + c.photo} alt={c.name} />
              ) : (
                <div className="no-photo">No photo</div>
              )}
              <div className="cat-card-body">
                <h3>{c.name}</h3>
                <p>{c.breed || 'Breed unknown'}</p>
                <p>{c.gender}{c.age ? `, ${c.age.split(' (')[0]}` : ''}</p>
                <div className="tags">
                  {c.vaccinated ? <span className="badge">Vaccinated</span> : null}
                  {c.neutered ? <span className="badge">Neutered</span> : null}
                </div>
                <Link className="btn small" to={`/cats/${c.id}`}>View details</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}