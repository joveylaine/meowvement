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
  const [previewCat, setPreviewCat] = useState(null);
  const [zoom, setZoom] = useState(1);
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

  useEffect(() => {
    if (!previewCat) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setPreviewCat(null);
      else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, +(z + 0.5).toFixed(1)));
      else if (e.key === '-') setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)));
      else if (e.key === '0') setZoom(1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewCat]);

  const openLightbox = (cat) => {
    setZoom(1);
    setPreviewCat(cat);
  };

  const handleWheelZoom = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((z) => Math.min(3, Math.max(1, +(z + delta).toFixed(2))));
  };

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
              onClick={(e) => {
                setFilters({ ...filters, ageGroup: stage });
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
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

      {/* Zoomable Cat Photo Lightbox */}
      {previewCat && previewCat.photo && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1050 }}
          onClick={() => setPreviewCat(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Photo of ${previewCat.name}`}
        >
          <div className="lightbox-modal" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <strong style={{ textTransform: 'capitalize', fontSize: 16 }}>
                  {previewCat.name}
                </strong>
                <p className="muted" style={{ margin: '2px 0 0', fontSize: 12.5 }}>
                  {previewCat.age ? previewCat.age.split(' (')[0] : 'Age unknown'}
                  {previewCat.color ? ` \u2022 ${previewCat.color}` : ''}
                  {previewCat.gender ? ` \u2022 ${previewCat.gender}` : ''}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <button
                  type="button"
                  className="btn small secondary"
                  onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))}
                  disabled={zoom <= 1}
                  aria-label="Zoom out"
                  title="Zoom out (-)"
                >
                  &minus;
                </button>
                <button
                  type="button"
                  className="btn small secondary"
                  onClick={() => setZoom(1)}
                  title="Reset zoom (100%)"
                  style={{ minWidth: 54 }}
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  className="btn small secondary"
                  onClick={() => setZoom((z) => Math.min(3, +(z + 0.5).toFixed(1)))}
                  disabled={zoom >= 3}
                  aria-label="Zoom in"
                  title="Zoom in (+)"
                >
                  +
                </button>
                <button
                  type="button"
                  className="lightbox-close"
                  onClick={() => setPreviewCat(null)}
                  aria-label="Close photo preview"
                >
                  &times;
                </button>
              </div>
            </div>

            <div
              className="lightbox-img-wrap"
              onWheel={handleWheelZoom}
              style={{
                overflow: zoom > 1 ? 'auto' : 'hidden',
                cursor: zoom > 1 ? 'zoom-out' : 'zoom-in',
              }}
              onClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
              title={zoom > 1 ? 'Click to reset zoom' : 'Click or scroll to zoom in'}
            >
              <img
                src={UPLOADS_URL + previewCat.photo}
                alt={previewCat.name}
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: 'transform 0.18s ease',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <span className="muted" style={{ fontSize: 12 }}>
                Tip: Click photo or use + / &minus; to zoom ({Math.round(zoom * 100)}%)
              </span>
              <Link
                className="btn small"
                to={`/cats/${previewCat.id}`}
                onClick={() => setPreviewCat(null)}
              >
                Meet {previewCat.name} &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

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
              {c.photo ? (
                <button
                  type="button"
                  className="cat-card-media"
                  onClick={() => openLightbox(c)}
                  aria-label={`View larger photo of ${c.name}`}
                  title={`Click to view & zoom ${c.name}'s photo`}
                  style={{
                    border: 'none',
                    padding: 0,
                    width: '100%',
                    textAlign: 'left',
                    cursor: 'zoom-in',
                  }}
                >
                  <img src={UPLOADS_URL + c.photo} alt={c.name} />
                  {c.status && (
                    <span className="cat-card-status-chip">{c.status}</span>
                  )}
                </button>
              ) : (
                <Link to={`/cats/${c.id}`} className="cat-card-media">
                  <div className="no-photo">No photo yet</div>
                  {c.status && (
                    <span className="cat-card-status-chip">{c.status}</span>
                  )}
                </Link>
              )}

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