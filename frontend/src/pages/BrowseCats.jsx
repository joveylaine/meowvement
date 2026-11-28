import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';
import EmptyState from '../components/EmptyState';

const COLORS = [
  'Black', 'White', 'Gray', 'Orange', 'Cream', 'Brown', 'Calico',
  'Tortoiseshell', 'Tabby', 'Black and White', 'Gray and White', 'Orange and White', 'Other',
];

export default function BrowseCats() {
  const [cats, setCats] = useState([]);
  const [filters, setFilters] = useState({ search: '', color: '', gender: '' });

  const loadCats = async (f = filters) => {
    const res = await api.get('/cats', { params: f });
    setCats(res.data);
  };

  useEffect(() => {
    loadCats();
  }, []);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
  const reset = () => {
    const empty = { search: '', color: '', gender: '' };
    setFilters(empty);
    loadCats(empty);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Adopt, Don&apos;t Shop</span>
          <h2>Browse Cats</h2>
        </div>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        Every rescue cat deserves a loving home—meet them by personality, age, and story.
      </p>

      <div className="filter-bar">
        <input
          name="search"
          placeholder="Search by name or personality..."
          value={filters.search}
          onChange={handleFilter}
        />
        <select name="color" value={filters.color} onChange={handleFilter}>
          <option value="">All coat colors</option>
          {COLORS.map((c) => <option key={c}>{c}</option>)}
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
        <EmptyState
          title="No cats matched your search"
          subtitle="Try resetting your filters to see all cats currently waiting for a home."
        />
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
                <p>
                  {c.gender}
                  {c.age ? ` \u2022 ${c.age.split(' (')[0]}` : ''}
                  {c.color ? ` \u2022 ${c.color}` : ''}
                </p>
                {c.description && (
                  <p className="cat-card-desc">{c.description}</p>
                )}
                <div className="tags">
                  {c.vaccinated ? <span className="badge">Vaccinated</span> : null}
                  {c.neutered ? <span className="badge">Spayed / Neutered</span> : null}
                </div>
                <Link className="btn small" to={`/cats/${c.id}`}>Meet {c.name}</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}