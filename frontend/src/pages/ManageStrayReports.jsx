import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';
import { splitLocation } from '../components/LocationPicker';
import EmptyState from '../components/EmptyState';

const STATUSES = ['Reported', 'Under Review', 'Possible Owner', 'Rescued', 'In Shelter', 'Rejected'];
const ACTIVE_STATUSES = ['Reported', 'Under Review', 'Possible Owner'];
const COMPLETED_STATUSES = ['Rescued', 'In Shelter', 'Rejected'];
const PROMOTABLE_STATUSES = ['Rescued', 'In Shelter'];

const COLORS = [
  'Black', 'White', 'Gray', 'Orange', 'Cream', 'Brown', 'Calico',
  'Tortoiseshell', 'Tabby', 'Black and White', 'Gray and White', 'Orange and White', 'Other',
];

const AGE_GROUPS = [
  'Kitten (under 6 months)',
  'Young (6 months to 1 year)',
  'Adult (1 to 7 years)',
  'Senior (over 7 years)',
];

const OWNED_LABEL = { yes: 'Yes', no: 'No', not_sure: 'Not sure' };
const badgeClass = (s) => `badge status-${s.replace(/\s+/g, '-').toLowerCase()}`;

const REMARK_PRESETS = {
  Reported: [
    { label: 'Queued for verification', text: 'Report received and queued for shelter verification.' },
  ],
  'Under Review': [
    { label: 'Team dispatched', text: 'Rescue team dispatched to the pinned location.' },
    { label: 'Verifying location', text: 'Verifying location details and assessing cat condition.' },
    { label: 'Coordinating with barangay', text: 'Coordinating with local barangay volunteers for rescue.' },
  ],
  'Possible Owner': [
    { label: 'Has collar / well-fed', text: 'Cat appears well-fed/collared; checking neighborhood for owner.' },
    { label: 'Owner verification period', text: 'Posted for owner verification period before opening for adoption.' },
    { label: 'Contacting community', text: 'Contacting local community group to locate possible owner.' },
  ],
  Rescued: [
    { label: 'Safely rescued', text: 'Safely rescued from location and brought in for care.' },
    { label: 'At vet checkup', text: 'Rescued; currently undergoing initial veterinary checkup.' },
    { label: 'Stabilized in care', text: 'Rescued and stabilized; preparing shelter profile.' },
  ],
  'In Shelter': [
    { label: 'Admitted to shelter', text: 'Admitted to shelter care; receiving food, shelter, and observation.' },
    { label: 'Vaccination & deworming', text: 'Undergoing vaccination and deworming before adoption listing.' },
  ],
  Rejected: [
    { label: 'Duplicate report', text: 'Duplicate report already logged by another community member.' },
    { label: 'Cat not found', text: 'Unable to locate the cat at the pinned address after inspection.' },
    { label: 'Outside coverage area', text: 'Outside current shelter rescue coverage area.' },
    { label: 'Unclear photo/location', text: 'Insufficient or unclear photo/location details to verify.' },
  ],
};

function getMapsUrl(location) {
  const { address, coords } = splitLocation(location);
  const query = coords ? `${coords[0]},${coords[1]}` : address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export default function ManageStrayReports() {
  const { confirm, notify } = useDialog();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const [reports, setReports] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [tab, setTab] = useState('active');
  const [filters, setFilters] = useState({ search: '', status: '' });

  // Review modal state
  const [reviewing, setReviewing] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'Under Review', remarks: '' });
  const [previewReport, setPreviewReport] = useState(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');

  // Promote-to-Shelter-Cats modal state
  const [promoting, setPromoting] = useState(null);
  const [promotedIds, setPromotedIds] = useState({});
  const [promoteForm, setPromoteForm] = useState({
    name: '',
    breed_id: '',
    gender: 'Unknown',
    age: 'Adult (1 to 7 years)',
    color: '',
    status: 'In Shelter',
    vaccinated: false,
    neutered: false,
    description: '',
  });
  const [promotePhoto, setPromotePhoto] = useState(null);
  const [promotePreview, setPromotePreview] = useState('');
  const [promoteError, setPromoteError] = useState('');
  const [promoteSaving, setPromoteSaving] = useState(false);

  const loadReports = async () => {
    try {
      setListError('');
      const res = await api.get('/stray-reports');
      setReports(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    loadReports();
    api.get('/breeds').then((res) => setBreeds(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (previewReport) setPreviewReport(null);
        else if (promoting) setPromoting(null);
        else if (reviewing) setReviewing(null);
      }
    };
    if (previewReport || reviewing || promoting) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewReport, reviewing, promoting]);

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    if (filters.status) {
      setFilters((prev) => ({ ...prev, status: '' }));
    }
  };

  const handleFilter = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const clearSearch = () => {
    setFilters((prev) => ({ ...prev, search: '' }));
    searchInputRef.current?.focus();
  };

  const resetFilters = () => {
    setFilters({ search: '', status: '' });
    searchInputRef.current?.focus();
  };

  const openReview = (r) => {
    setReviewing(r);
    setReviewForm({ status: r.status, remarks: r.remarks || '' });
    setError('');
  };

  const saveReview = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.patch(`/stray-reports/${reviewing.id}/status`, reviewForm);
      notify(`Report #${reviewing.id} updated.`);
      setReviewing(null);
      loadReports();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    }
  };

  const openPromote = (r) => {
    const cleanAddr = splitLocation(r.location).address;
    const matchedColor = COLORS.find((c) =>
      (r.description || '').toLowerCase().includes(c.toLowerCase())
    ) || 'Other';

    setReviewing(null);
    setPromoting(r);
    setPromoteError('');
    setPromotePhoto(null);
    setPromotePreview(r.photo ? UPLOADS_URL + r.photo : '');
    setPromoteForm({
      name: '',
      breed_id: breeds[0]?.id || '',
      gender: 'Unknown',
      age: 'Adult (1 to 7 years)',
      color: matchedColor,
      status: 'In Shelter',
      vaccinated: false,
      neutered: false,
      description: `Rescued from ${cleanAddr}.${r.description ? ` ${r.description}` : ''}`,
    });
  };

  const handlePromotePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPromotePhoto(file);
    setPromotePreview(URL.createObjectURL(file));
  };

  const submitPromote = async (e) => {
    e.preventDefault();
    setPromoteError('');
    if (!promoteForm.name.trim()) {
      setPromoteError('Please give this rescued cat a shelter name.');
      return;
    }

    try {
      setPromoteSaving(true);
      const fd = new FormData();
      Object.entries(promoteForm).forEach(([k, v]) => {
        fd.append(k, typeof v === 'boolean' ? (v ? '1' : '0') : v);
      });
      if (promotePhoto) {
        fd.append('photo', promotePhoto);
      } else if (promoting.photo) {
        fd.append('existing_photo', promoting.photo);
      }

      await api.post('/cats', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setPromotedIds((prev) => ({ ...prev, [promoting.id]: true }));
      notify(`${promoteForm.name} added to Shelter Cats (${promoteForm.status})!`);
      setPromoting(null);
    } catch (err) {
      setPromoteError(err.response?.data?.message || 'Could not add cat to shelter catalog');
    } finally {
      setPromoteSaving(false);
    }
  };

  const handleDelete = async (r) => {
    const cleanAddr = splitLocation(r.location).address;
    const ok = await confirm({
      title: 'Delete this report?',
      message: `Report #${r.id} at "${cleanAddr}" will be removed. This cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/stray-reports/${r.id}`);
      notify(`Report #${r.id} deleted.`);
      loadReports();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not delete', 'error');
    }
  };

  const activeCount = reports.filter((r) => ACTIVE_STATUSES.includes(r.status)).length;
  const completedCount = reports.filter((r) => COMPLETED_STATUSES.includes(r.status)).length;

  const visibleReports = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    return reports.filter((r) => {
      if (tab === 'active' && !ACTIVE_STATUSES.includes(r.status)) return false;
      if (tab === 'completed' && !COMPLETED_STATUSES.includes(r.status)) return false;
      if (filters.status && r.status !== filters.status) return false;

      if (!q) return true;

      const address = splitLocation(r.location).address.toLowerCase();
      const desc = (r.description || '').toLowerCase();
      const reporter = (r.reported_by || '').toLowerCase();
      const contact = (r.contact || '').toLowerCase();
      const remarks = (r.remarks || '').toLowerCase();
      const idStr = `#${r.id}`;

      return (
        address.includes(q) ||
        desc.includes(q) ||
        reporter.includes(q) ||
        contact.includes(q) ||
        remarks.includes(q) ||
        idStr.includes(q)
      );
    });
  }, [reports, tab, filters]);

  const statusDropdownOptions =
    tab === 'active'
      ? ACTIVE_STATUSES
      : tab === 'completed'
        ? COMPLETED_STATUSES
        : STATUSES;

  const hasActiveFilter = Boolean(filters.search.trim() || filters.status);

  const emptyTitle =
    tab === 'active'
      ? 'No active stray reports needing action'
      : tab === 'completed'
        ? 'No rescued or closed reports yet'
        : 'No stray reports found';

  const emptySubtitle = hasActiveFilter
    ? 'No reports matched your current search or status filter.'
    : tab === 'active'
      ? 'All community reports have been reviewed or rescued. Check back when new sightings come in!'
      : 'Completed rescues and closed reports will appear here once updated.';

  const presets = REMARK_PRESETS[reviewForm.status] || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Shelter Operations</span>
          <h2>Manage Stray Reports</h2>
        </div>
      </div>

      {/* Active Queue vs. Rescued/Closed History Tabs */}
      <div className="status-tab-row" role="tablist" aria-label="Stray report queues">
        {[
          { id: 'active', label: 'Active Queue', count: activeCount },
          { id: 'completed', label: 'Rescued & Closed', count: completedCount },
          { id: 'all', label: 'All Reports', count: reports.length },
        ].map((item) => {
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`status-tab-pill ${isActive ? 'active' : ''}`}
              onClick={(e) => {
                handleTabChange(item.id);
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
            >
              <span>{item.label}</span>
              <span className="status-tab-count">{item.count}</span>
            </button>
          );
        })}
      </div>

      {/* Image Lightbox Modal */}
      {previewReport && previewReport.photo && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1050 }}
          onClick={() => setPreviewReport(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Stray report photo preview"
        >
          <div className="lightbox-modal" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <strong>
                  Report #{previewReport.id} &bull; {splitLocation(previewReport.location).address}
                </strong>
                <p className="muted" style={{ margin: '2px 0 0' }}>
                  Reported by {previewReport.reported_by}{' '}
                  {previewReport.date_seen ? `on ${previewReport.date_seen}` : ''} &bull;{' '}
                  <a href={getMapsUrl(previewReport.location)} target="_blank" rel="noreferrer" className="map-ext-link">
                    Open in Google Maps ↗
                  </a>
                </p>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setPreviewReport(null)}
                aria-label="Close image preview"
              >
                &times;
              </button>
            </div>

            <div className="lightbox-img-wrap">
              <img
                src={UPLOADS_URL + previewReport.photo}
                alt={`Stray at ${splitLocation(previewReport.location).address}`}
              />
            </div>

            {previewReport.description && (
              <p className="lightbox-desc">{previewReport.description}</p>
            )}
          </div>
        </div>
      )}

      {/* Review Decision Modal */}
      {reviewing && (
        <div
          className="modal-backdrop"
          onClick={() => setReviewing(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Review Report #${reviewing.id}`}
        >
          <form className="review-modal" onSubmit={saveReview} onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <span className="dash-eyebrow" style={{ marginBottom: 2 }}>Report Inspection</span>
                <h3 style={{ margin: 0, fontSize: 19 }}>Review Report #{reviewing.id}</h3>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setReviewing(null)}
                aria-label="Close review modal"
              >
                &times;
              </button>
            </div>

            <div className="review-preview-row">
              {reviewing.photo && (
                <img
                  src={UPLOADS_URL + reviewing.photo}
                  alt="stray"
                  className="review-thumb"
                  title="Click to enlarge"
                  onClick={() => setPreviewReport(reviewing)}
                />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontWeight: 600 }}>
                  {splitLocation(reviewing.location).address}
                </p>
                <a href={getMapsUrl(reviewing.location)} target="_blank" rel="noreferrer" className="map-ext-link">
                  Open in Google Maps ↗
                </a>
                <p className="muted" style={{ margin: '6px 0 0' }}>
                  <strong>Owner Clue:</strong> {OWNED_LABEL[reviewing.looks_owned]} &bull;{' '}
                  <strong>Notes:</strong> {reviewing.description || 'No description provided'}
                </p>
              </div>
            </div>

            {error && <p className="error">{error}</p>}

            <div className="review-field-group">
              <label className="review-label" htmlFor="review-status-select">Status</label>
              <select
                id="review-status-select"
                className="review-select"
                value={reviewForm.status}
                onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}
              >
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>

            {reviewForm.status === 'Possible Owner' && (
              <p className="muted" style={{ margin: 0, background: '#F5DDFF', color: '#5A1B75', padding: '8px 12px', borderRadius: 8 }}>
                Owner hold active: This cat will stay hidden from Browse Cats while checking for its owner.
              </p>
            )}

            {presets.length > 0 && (
              <div className="preset-box">
                <span className="preset-label">Quick Remarks (tap to insert)</span>
                <div className="preset-chips">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className={`preset-chip ${reviewForm.remarks === p.text ? 'active' : ''}`}
                      onClick={() => setReviewForm({ ...reviewForm, remarks: p.text })}
                    >
                      + {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="review-field-group">
              <label className="review-label" htmlFor="review-remarks-box">
                Remarks {['Rejected', 'Possible Owner'].includes(reviewForm.status) ? '(required)' : '(optional)'}
              </label>
              <textarea
                id="review-remarks-box"
                className="review-textarea"
                rows="3"
                placeholder="Choose a quick remark above or write custom notes for the reporter..."
                value={reviewForm.remarks}
                onChange={(e) => setReviewForm({ ...reviewForm, remarks: e.target.value })}
              />
            </div>

            <div className="review-modal-actions">
              {PROMOTABLE_STATUSES.includes(reviewForm.status) && (
                <button
                  type="button"
                  className="btn secondary"
                  style={{ marginRight: 'auto' }}
                  onClick={() => openPromote(reviewing)}
                >
                  + Promote to Shelter Cats
                </button>
              )}
              <button type="button" className="btn secondary" onClick={() => setReviewing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn">
                Save Decision
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Promote Rescued Stray to Shelter Cats Modal */}
      {promoting && (
        <div
          className="modal-backdrop"
          onClick={() => setPromoting(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Promote rescued cat to shelter catalog"
        >
          <form className="review-modal cat-modal" onSubmit={submitPromote} onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <span className="dash-eyebrow" style={{ marginBottom: 2 }}>
                  From Report #{promoting.id}
                </span>
                <h3 style={{ margin: 0, fontSize: 19 }}>Promote to Shelter Cats</h3>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setPromoting(null)}
                aria-label="Close promote modal"
              >
                &times;
              </button>
            </div>

            <div className="cat-upload-row">
              {promotePreview ? (
                <img src={promotePreview} alt="Cat preview" className="cat-upload-preview" />
              ) : (
                <div className="cat-upload-placeholder">No photo</div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>
                  {promotePhoto ? 'Using new shelter photo' : 'Pre-filled from stray report photo'}
                </span>
                <label className="btn small secondary file-pick-btn">
                  Replace with Shelter Portrait
                  <input type="file" accept="image/*" hidden onChange={handlePromotePhoto} />
                </label>
              </div>
            </div>

            {promoteError && <p className="error">{promoteError}</p>}

            <div className="cat-modal-grid">
              <div className="review-field-group">
                <label className="review-label">Shelter Name *</label>
                <input
                  className="review-input"
                  placeholder="e.g., Mochi, Tala, Ginger..."
                  value={promoteForm.name}
                  onChange={(e) => setPromoteForm({ ...promoteForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="review-field-group">
                <label className="review-label">Initial Shelter Status</label>
                <select
                  className="review-select"
                  value={promoteForm.status}
                  onChange={(e) => setPromoteForm({ ...promoteForm, status: e.target.value })}
                >
                  <option value="In Shelter">In Shelter (Hidden until ready)</option>
                  <option value="Available">Available (Live on Browse Cats)</option>
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label">Breed *</label>
                <select
                  className="review-select"
                  value={promoteForm.breed_id}
                  onChange={(e) => setPromoteForm({ ...promoteForm, breed_id: e.target.value })}
                  required
                >
                  <option value="">Select breed</option>
                  {breeds.map((b) => (
                    <option key={b.id} value={b.id}>{b.breed_name}</option>
                  ))}
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label">Gender</label>
                <select
                  className="review-select"
                  value={promoteForm.gender}
                  onChange={(e) => setPromoteForm({ ...promoteForm, gender: e.target.value })}
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Unknown</option>
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label">Age Stage</label>
                <select
                  className="review-select"
                  value={promoteForm.age}
                  onChange={(e) => setPromoteForm({ ...promoteForm, age: e.target.value })}
                >
                  {AGE_GROUPS.map((a) => <option key={a}>{a}</option>)}
                </select>
              </div>

              <div className="review-field-group">
                <label className="review-label">Coat Color</label>
                <select
                  className="review-select"
                  value={promoteForm.color}
                  onChange={(e) => setPromoteForm({ ...promoteForm, color: e.target.value })}
                >
                  {COLORS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="toggle-pill-row">
              <label className={`toggle-pill ${promoteForm.vaccinated ? 'checked' : ''}`}>
                <input
                  type="checkbox"
                  checked={promoteForm.vaccinated}
                  onChange={(e) => setPromoteForm({ ...promoteForm, vaccinated: e.target.checked })}
                />
                <span>{promoteForm.vaccinated ? '✓ Vaccinated' : 'Vaccinated'}</span>
              </label>
              <label className={`toggle-pill ${promoteForm.neutered ? 'checked' : ''}`}>
                <input
                  type="checkbox"
                  checked={promoteForm.neutered}
                  onChange={(e) => setPromoteForm({ ...promoteForm, neutered: e.target.checked })}
                />
                <span>{promoteForm.neutered ? '✓ Spayed / Neutered' : 'Spayed / Neutered'}</span>
              </label>
            </div>

            <div className="review-field-group">
              <label className="review-label">Personality &amp; Rescue Story *</label>
              <textarea
                className="review-textarea"
                value={promoteForm.description}
                onChange={(e) => setPromoteForm({ ...promoteForm, description: e.target.value })}
                required
              />
            </div>

            <div className="review-modal-actions">
              <button type="button" className="btn secondary" onClick={() => setPromoting(null)}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={promoteSaving}>
                {promoteSaving ? 'Adding...' : 'Add to Shelter Cats'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Accessible Live Search & Status Filter Bar */}
      <div className="mv-search-bar" role="search" aria-label="Filter stray reports">
        <div className="mv-search-input-wrap">
          <svg
            className="mv-search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <label htmlFor="stray-search-input" className="mv-sr-only">
            Search stray reports by street, condition, or reporter
          </label>
          <input
            ref={searchInputRef}
            id="stray-search-input"
            type="search"
            name="search"
            placeholder="Search street, cat condition, or reporter..."
            value={filters.search}
            onChange={handleFilter}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && filters.search) {
                e.stopPropagation();
                clearSearch();
              }
            }}
          />
          {filters.search && (
            <button
              type="button"
              className="mv-search-clear"
              onClick={clearSearch}
              aria-label="Clear search text"
              title="Clear search"
            >
              &times;
            </button>
          )}
        </div>

        <label htmlFor="stray-status-filter" className="mv-sr-only">
          Filter by report status
        </label>
        <select
          id="stray-status-filter"
          name="status"
          className="mv-status-select"
          value={filters.status}
          onChange={handleFilter}
        >
          <option value="">All statuses in tab</option>
          {statusDropdownOptions.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        {hasActiveFilter && (
          <button type="button" className="btn small secondary" onClick={resetFilters}>
            Reset
          </button>
        )}
      </div>

      {listError && <p className="error">{listError}</p>}

      {visibleReports.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          subtitle={emptySubtitle}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="table-wrap desktop-only-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Reported By</th>
                  <th>Location &amp; Date Seen</th>
                  <th>Looks Owned</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th>Actions</th>
                  <th>Shelter Catalog</th>
                </tr>
              </thead>
              <tbody>
                {visibleReports.map((r) => {
                  const isReadyToPromote = PROMOTABLE_STATUSES.includes(r.status);
                  const isPromoted = Boolean(promotedIds[r.id]);

                  return (
                    <tr key={r.id}>
                      <td>
                        {r.photo ? (
                          <button
                            type="button"
                            className="thumb-btn"
                            onClick={() => setPreviewReport(r)}
                            title="Click to view full photo"
                          >
                            <img className="thumb" src={UPLOADS_URL + r.photo} alt="stray" />
                          </button>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        <strong>{r.reported_by}</strong>
                        <br />
                        <small className="muted">{r.contact || ''}</small>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{splitLocation(r.location).address}</div>
                        <small className="muted">
                          {r.date_seen ? `Seen ${r.date_seen} • ` : ''}
                          <a href={getMapsUrl(r.location)} target="_blank" rel="noreferrer" className="map-ext-link">
                            Google Maps ↗
                          </a>
                        </small>
                      </td>
                      <td className="nowrap">{OWNED_LABEL[r.looks_owned]}</td>
                      <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                      <td style={{ maxWidth: 260 }}>{r.remarks || '-'}</td>
                      <td className="nowrap">
                        <button className="btn small" onClick={() => openReview(r)}>Review</button>{' '}
                        <button className="btn small danger" onClick={() => handleDelete(r)}>Delete</button>
                      </td>
                      <td className="nowrap">
                        {isPromoted ? (
                          <button
                            type="button"
                            className="btn small secondary"
                            onClick={() => navigate('/admin/cats')}
                          >
                            ✓ In Shelter Cats
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={`btn small promote-btn ${isReadyToPromote ? 'ready' : 'locked'}`}
                            disabled={!isReadyToPromote}
                            title={
                              isReadyToPromote
                                ? 'Add this rescued cat to Shelter Cats'
                                : 'Set status to Rescued or In Shelter first'
                            }
                            onClick={() => isReadyToPromote && openPromote(r)}
                          >
                            Promote for Adoption
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (<= 768px) */}
          <div className="mobile-report-cards">
            {visibleReports.map((r) => {
              const isReadyToPromote = PROMOTABLE_STATUSES.includes(r.status);
              const isPromoted = Boolean(promotedIds[r.id]);
              const cleanAddr = splitLocation(r.location).address;

              return (
                <article key={r.id} className="m-report-card">
                  {/* Top Header: Photo + Location Title + Status */}
                  <div className="m-report-head">
                    {r.photo ? (
                      <button
                        type="button"
                        className="thumb-btn"
                        onClick={() => setPreviewReport(r)}
                        title="Tap to enlarge photo"
                      >
                        <img className="m-report-thumb" src={UPLOADS_URL + r.photo} alt="stray" />
                      </button>
                    ) : (
                      <div className="m-report-thumb m-report-no-photo">No Photo</div>
                    )}

                    <div className="m-report-title-col">
                      <div className="m-report-top-line">
                        <span className="m-report-id">#{r.id}</span>
                        <span className={badgeClass(r.status)}>{r.status}</span>
                      </div>
                      <h4 className="m-report-address">{cleanAddr}</h4>
                      <div className="m-report-sub">
                        {r.date_seen && <span>Seen {r.date_seen} &bull; </span>}
                        <a href={getMapsUrl(r.location)} target="_blank" rel="noreferrer" className="map-ext-link">
                          Maps ↗
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Clean Metadata Strip */}
                  <div className="m-report-meta">
                    <div className="m-report-row">
                      <span className="m-report-label">Reporter</span>
                      <span className="m-report-val">
                        <strong>{r.reported_by}</strong>
                        {r.contact ? ` • ${r.contact}` : ''}
                      </span>
                    </div>
                    <div className="m-report-row">
                      <span className="m-report-label">Owned Clue</span>
                      <span className="m-report-val">{OWNED_LABEL[r.looks_owned]}</span>
                    </div>
                    {r.remarks && (
                      <div className="m-report-row">
                        <span className="m-report-label">Remarks</span>
                        <span className="m-report-val">{r.remarks}</span>
                      </div>
                    )}
                  </div>

                  {/* Card Footer Buttons */}
                  <div className="m-report-actions">
                    <button type="button" className="btn small" onClick={() => openReview(r)}>
                      Review
                    </button>
                    <button type="button" className="btn small danger" onClick={() => handleDelete(r)}>
                      Delete
                    </button>
                    {isPromoted ? (
                      <button
                        type="button"
                        className="btn small secondary m-report-full-btn"
                        onClick={() => navigate('/admin/cats')}
                      >
                        ✓ In Shelter Cats
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`btn small promote-btn m-report-full-btn ${isReadyToPromote ? 'ready' : 'locked'}`}
                        disabled={!isReadyToPromote}
                        onClick={() => isReadyToPromote && openPromote(r)}
                      >
                        Promote for Adoption
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}