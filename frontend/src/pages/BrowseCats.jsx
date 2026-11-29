import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';
import EmptyState from '../components/EmptyState';

const COLORS = [
  'Black', 'White', 'Gray', 'Orange', 'Cream', 'Brown', 'Calico',
  'Tortoiseshell', 'Tabby', 'Black and White', 'Gray and White', 'Orange and White', 'Other',
];

const AGE_CHIPS = ['All Ages', 'Kitten', 'Young', 'Adult', 'Senior'];

export default function BrowseCats() {
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    color: '',
    gender: '',
    ageGroup: 'All Ages',
    medicalOnly: false,
  });

  useEffect(() => {
    setLoading(true);
    api.get('/cats')
      .then((res) => setCats(res.data))
      .catch((err) => setError(err.response?.data?.message || err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredCats = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return cats.filter((c) => {
      if (filters.color && (c.color || '').toLowerCase() !== filters.color.toLowerCase()) {
        return false;
      }
      if (filters.gender && c.gender !== filters.gender) {
        return false;
      }
      if (filters.ageGroup !== 'All Ages') {
        const shortAge = (c.age || '').split(' (')[0].toLowerCase();
        if (shortAge !== filters.ageGroup.toLowerCase()) return false;
      }
      if (filters.medicalOnly && (!c.vaccinated || !c.neutered)) {
        return false;
      }
      if (q) {
        const haystack = `${c.name} ${c.description || ''} ${c.color || ''} ${c.breed || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [cats, filters]);

  const hasActiveFilters = Boolean(
    filters.search ||
    filters.color ||
    filters.gender ||
    filters.ageGroup !== 'All Ages' ||
    filters.medicalOnly
  );

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const reset = () =>
    setFilters({
      search: '',
      color: '',
      gender: '',
      ageGroup: 'All Ages',
      medicalOnly: false,
    });

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Adopt, Don&apos;t Shop</span>
          <h2>Browse Cats</h2>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            Every rescue cat deserves a loving home—meet them by personality, age, and story.
          </p>
        </div>

        {!loading && (
          <span className="browse-count-pill">
            {filteredCats.length} {filteredCats.length === 1 ? 'cat' : 'cats'} waiting
          </span>
        )}
      </div>

      {/* Quick Age Stage Pills */}
      <div className="status-tab-row" role="tablist" aria-label="Filter cats by age group">
        {AGE_CHIPS.map((stage) => {
          const active = filters.ageGroup === stage;
          return (
            <button
              key={stage}
              type="button"
              role="tab"
              aria-selected={active}
              className={`status-tab-pill ${active ? 'active' : ''}`}
              onClick={() => setFilters({ ...filters, ageGroup: stage })}
            >
              <span>{stage}</span>
            </button>
          );
        })}
      </div>

      {/* Live Search & Coat Filters */}
      <div className="filter-bar">
        <input
          name="search"
          placeholder="Search name, color, or personality..."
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

        <label className={`toggle-pill ${filters.medicalOnly ? 'checked' : ''}`} style={{ cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.medicalOnly}
            onChange={(e) => setFilters({ ...filters, medicalOnly: e.target.checked })}
          />
          <span>{filters.medicalOnly ? '✓ Vax & Fixed Ready' : 'Vax & Fixed Ready'}</span>
        </label>

        {hasActiveFilters && (
          <button type="button" className="secondary" onClick={reset}>
            Clear Filters
          </button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p className="muted">Finding rescue cats...</p>
      ) : filteredCats.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No cats matched your search' : 'No cats ready for adoption right now'}
          subtitle={
            hasActiveFilters
              ? 'Try clearing or adjusting your filters to meet all cats currently waiting for a home.'
              : 'Our shelter team is currently caring for rescued cats—check back soon once they are cleared for adoption!'
          }
        />
      ) : (
        <div className="cat-grid">
          {filteredCats.map((c) => (
            <div className="cat-card refined" key={c.id}>
              <Link to={`/cats/${c.id}`} className="cat-card-media">
                {c.photo ? (
                  <img src={UPLOADS_URL + c.photo} alt={c.name} />
                ) : (
                  <div className="no-photo">No photo yet</div>
                )}
                {c.status && (
                  <span className="cat-card-status-chip">{c.status}</span>
                )}
              </Link>

              <div className="cat-card-body">
                <div className="cat-card-title-row">
                  <h3 style={{ textTransform: 'capitalize' }}>{c.name}</h3>
                  <span className="cat-gender-chip">{c.gender}</span>
                </div>

                <p className="cat-card-meta">
                  {c.age ? c.age.split(' (')[0] : 'Age unknown'}
                  {c.color ? ` \u2022 ${c.color}` : ''}
                </p>

                {c.description && (
                  <p className="cat-card-desc">{c.description}</p>
                )}

                <div className="tags" style={{ marginTop: 'auto' }}>
                  {c.vaccinated ? <span className="med-tag yes">✓ Vaccinated</span> : null}
                  {c.neutered ? <span className="med-tag yes">✓ Spayed / Neutered</span> : null}
                </div>

                <Link className="btn small cat-meet-btn" to={`/cats/${c.id}`}>
                  Meet {c.name} &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}