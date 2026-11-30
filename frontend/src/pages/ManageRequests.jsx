import { useEffect, useMemo, useRef, useState } from 'react';
import api, { UPLOADS_URL } from '../api';
import { useDialog } from '../components/DialogProvider';
import EmptyState from '../components/EmptyState';

const STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];
const QUICK_TABS = ['All', 'Pending', 'Approved', 'Rejected', 'Cancelled'];
const badgeClass = (s) => `badge status-${(s || '').replace(/\s+/g, '-').toLowerCase()}`;

const DECISION_PRESETS = {
  Approved: [
    { label: 'Home & care verified', text: 'Application approved! Home setup and pet care readiness verified. Please coordinate pickup schedule with the shelter.' },
    { label: 'Ready for meet-and-greet', text: 'Approved for adoption! Visit the shelter during operating hours to finalize adoption paperwork.' },
  ],
  Rejected: [
    { label: 'Incomplete home readiness', text: 'Unable to approve at this time due to incomplete indoor safety / home readiness requirements.' },
    { label: 'Cat matched with another adopter', text: 'This cat has already been matched with an approved adopter. You are welcome to apply for another available cat.' },
    { label: 'Unable to reach applicant', text: 'Unable to reach applicant for verification after multiple attempts.' },
  ],
};

export default function ManageRequests() {
  const { confirm, notify } = useDialog();
  const searchInputRef = useRef(null);

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [reviewing, setReviewing] = useState(null);
  const [decision, setDecision] = useState({ status: 'Approved', admin_remarks: '' });
  const [previewReq, setPreviewReq] = useState(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadRequests = async () => {
    try {
      setLoading(true);
      setListError('');
      const res = await api.get('/adoption-requests');
      setRequests(res.data);
    } catch (err) {
      setListError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (previewReq) setPreviewReq(null);
        else if (reviewing) setReviewing(null);
      }
    };
    if (previewReq || reviewing) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewReq, reviewing]);

  const statusCounts = useMemo(() => {
    const counts = { All: requests.length };
    STATUSES.forEach((s) => {
      counts[s] = requests.filter((r) => r.status === s).length;
    });
    return counts;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return requests.filter((r) => {
      if (filters.status && r.status !== filters.status) return false;
      if (!q) return true;

      const haystack = `${r.cat_name || ''} ${r.breed || ''} ${r.requested_by || ''} ${r.requester_email || ''} ${r.contact_number || ''} ${r.home_type || ''} ${r.reason || ''} #${r.id}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [requests, filters]);

  const hasActiveFilters = Boolean(filters.search.trim() || filters.status);

  const handleFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });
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
    setDecision({ status: 'Approved', admin_remarks: '' });
    setError('');
  };

  const saveDecision = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setSaving(true);
      await api.patch(`/adoption-requests/${reviewing.id}/decision`, decision);
      notify(`Request #${reviewing.id} marked as ${decision.status}.`);
      setReviewing(null);
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r) => {
    const ok = await confirm({
      title: 'Delete this request?',
      message: `Request #${r.id} for ${r.cat_name} will be removed. This cannot be undone.`,
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/adoption-requests/${r.id}`);
      notify(`Request #${r.id} deleted.`);
      loadRequests();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not delete', 'error');
    }
  };

  const presets = DECISION_PRESETS[decision.status] || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Shelter Operations</span>
          <h2>Manage Requests</h2>
        </div>
      </div>

      {/* Quick Status Tabs */}
      <div className="status-tab-row" role="tablist" aria-label="Filter adoption requests by status">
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

      {/* Enlarged Cat Photo Lightbox */}
      {previewReq && previewReq.cat_photo && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 1050 }}
          onClick={() => setPreviewReq(null)}
          role="dialog"
          aria-modal="true"
          aria-label={previewReq.cat_name}
        >
          <div className="lightbox-modal" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <strong style={{ textTransform: 'capitalize' }}>
                  {previewReq.cat_name} &bull; Request #{previewReq.id}
                </strong>
                <p className="muted" style={{ margin: '2px 0 0' }}>
                  Requested by {previewReq.requested_by} &bull; {previewReq.status}
                </p>
              </div>
              <button
                type="button"
                className="lightbox-close"
                onClick={() => setPreviewReq(null)}
                aria-label="Close photo preview"
              >
                &times;
              </button>
            </div>
            <div className="lightbox-img-wrap">
              <img src={UPLOADS_URL + previewReq.cat_photo} alt={previewReq.cat_name} />
            </div>
            {previewReq.reason && <p className="lightbox-desc">{previewReq.reason}</p>}
          </div>
        </div>
      )}

      {/* Review Adoption Application Modal */}
      {reviewing && (
        <div
          className="modal-backdrop"
          onClick={() => setReviewing(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Review Request #${reviewing.id}`}
        >
          <form className="review-modal" onSubmit={saveDecision} onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <div>
                <span className="dash-eyebrow" style={{ marginBottom: 2 }}>Adoption Screening</span>
                <h3 style={{ margin: 0, fontSize: 19 }}>Review Request #{reviewing.id}</h3>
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
              {reviewing.cat_photo && (
                <img
                  src={UPLOADS_URL + reviewing.cat_photo}
                  alt={reviewing.cat_name}
                  className="review-thumb"
                  title="Click to enlarge"
                  onClick={() => setPreviewReq(reviewing)}
                />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: 15, textTransform: 'capitalize' }}>
                  {reviewing.cat_name}{' '}
                  <span className="muted" style={{ fontWeight: 500, fontSize: 13 }}>
                    ({reviewing.breed || 'Breed unknown'})
                  </span>
                </p>
                <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
                  <strong>Applicant:</strong> {reviewing.requested_by} ({reviewing.requester_email})
                </p>
                <p className="muted" style={{ margin: '2px 0 0', fontSize: 13 }}>
                  <strong>Contact:</strong> {reviewing.contact_number} &bull;{' '}
                  <strong>Home:</strong> {reviewing.home_type}
                </p>
              </div>
            </div>

            <div className="m-report-meta">
              <div className="m-report-row">
                <span className="m-report-label">Experience</span>
                <span className="m-report-val">{reviewing.pet_experience || 'Not specified'}</span>
              </div>
              <div className="m-report-row">
                <span className="m-report-label">Reason</span>
                <span className="m-report-val">{reviewing.reason || 'No reason provided'}</span>
              </div>
              <div className="m-report-row">
                <span className="m-report-label">Agreement</span>
                <span className="m-report-val">
                  Signed {reviewing.agreed_at ? new Date(reviewing.agreed_at).toLocaleString() : 'Yes'}
                </span>
              </div>
            </div>

            {error && <p className="error">{error}</p>}

            <div className="review-field-group">
              <label className="review-label" htmlFor="req-decision-select">Decision</label>
              <select
                id="req-decision-select"
                className="review-select"
                value={decision.status}
                onChange={(e) => setDecision({ ...decision, status: e.target.value })}
              >
                <option>Approved</option>
                <option>Rejected</option>
              </select>
            </div>

            {presets.length > 0 && (
              <div className="preset-box">
                <span className="preset-label">Quick Remarks (tap to insert)</span>
                <div className="preset-chips">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className={`preset-chip ${decision.admin_remarks === p.text ? 'active' : ''}`}
                      onClick={() => setDecision({ ...decision, admin_remarks: p.text })}
                    >
                      + {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="review-field-group">
              <label className="review-label" htmlFor="req-remarks-box">
                Admin Remarks {decision.status === 'Rejected' ? '(required)' : '(optional)'}
              </label>
              <textarea
                id="req-remarks-box"
                className="review-textarea"
                rows="3"
                placeholder="Choose a quick remark above or write feedback for the adopter..."
                value={decision.admin_remarks}
                onChange={(e) => setDecision({ ...decision, admin_remarks: e.target.value })}
              />
            </div>

            <div className="review-modal-actions">
              <button type="button" className="btn secondary" onClick={() => setReviewing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={saving}>
                {saving ? 'Saving...' : 'Save Decision'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Accessible Live Search & Status Filter Bar */}
      <div className="mv-search-bar" role="search" aria-label="Filter adoption requests">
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
          <label htmlFor="req-search-input" className="mv-sr-only">
            Search adoption requests by cat, adopter, or reason
          </label>
          <input
            ref={searchInputRef}
            id="req-search-input"
            type="search"
            name="search"
            placeholder="Search cat, adopter, or reason..."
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

        <label htmlFor="req-status-filter" className="mv-sr-only">
          Filter by request status
        </label>
        <select
          id="req-status-filter"
          name="status"
          className="mv-status-select"
          value={filters.status}
          onChange={handleFilter}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn small secondary" onClick={resetFilters}>
            Reset
          </button>
        )}
      </div>

      {listError && <p className="error">{listError}</p>}

      {loading ? (
        <p className="muted">Loading adoption requests...</p>
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No matching adoption requests' : 'No adoption requests yet'}
          subtitle={
            hasActiveFilters
              ? 'No requests matched your current search or status filter.'
              : 'When community members apply to adopt a shelter cat, their requests will appear here.'
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="table-wrap desktop-only-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cat</th>
                  <th>Name</th>
                  <th>Requested By</th>
                  <th>Home Type</th>
                  <th>Sent</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.cat_photo ? (
                        <button
                          type="button"
                          className="thumb-btn"
                          onClick={() => setPreviewReq(r)}
                          title="Click to view full photo"
                        >
                          <img className="thumb" src={UPLOADS_URL + r.cat_photo} alt={r.cat_name} />
                        </button>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>
                      <strong style={{ textTransform: 'capitalize' }}>{r.cat_name}</strong>
                      {r.breed && (
                        <>
                          <br />
                          <small className="muted">{r.breed}</small>
                        </>
                      )}
                    </td>
                    <td>
                      <strong>{r.requested_by}</strong>
                      <br />
                      <small className="muted">{r.contact_number || ''}</small>
                    </td>
                    <td>{r.home_type}</td>
                    <td className="nowrap">
                      {new Date(r.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                    <td style={{ maxWidth: 260 }}>{r.admin_remarks || '-'}</td>
                    <td className="nowrap">
                      {r.status === 'Pending' && (
                        <>
                          <button className="btn small" onClick={() => openReview(r)}>Review</button>{' '}
                        </>
                      )}
                      {r.status !== 'Approved' && (
                        <button className="btn small danger" onClick={() => handleDelete(r)}>Delete</button>
                      )}
                      {r.status === 'Approved' && <span className="muted">Adoption record</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (<= 768px) */}
          <div className="mobile-report-cards">
            {filteredRequests.map((r) => (
              <article key={r.id} className="m-report-card">
                <div className="m-report-head">
                  {r.cat_photo ? (
                    <button
                      type="button"
                      className="thumb-btn"
                      onClick={() => setPreviewReq(r)}
                      title="Tap to enlarge photo"
                    >
                      <img className="m-report-thumb" src={UPLOADS_URL + r.cat_photo} alt={r.cat_name} />
                    </button>
                  ) : (
                    <div className="m-report-thumb m-report-no-photo">No Photo</div>
                  )}

                  <div className="m-report-title-col">
                    <div className="m-report-top-line">
                      <span className="m-report-id">#{r.id}</span>
                      <span className={badgeClass(r.status)}>{r.status}</span>
                    </div>
                    <h4 className="m-report-address" style={{ textTransform: 'capitalize' }}>
                      {r.cat_name}
                    </h4>
                    <div className="m-report-sub">
                      Sent{' '}
                      {new Date(r.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                      {r.home_type ? ` • ${r.home_type}` : ''}
                    </div>
                  </div>
                </div>

                <div className="m-report-meta">
                  <div className="m-report-row">
                    <span className="m-report-label">Applicant</span>
                    <span className="m-report-val">
                      <strong>{r.requested_by}</strong>
                      {r.contact_number ? ` • ${r.contact_number}` : ''}
                    </span>
                  </div>
                  {r.reason && (
                    <div className="m-report-row">
                      <span className="m-report-label">Reason</span>
                      <span className="m-report-val">{r.reason}</span>
                    </div>
                  )}
                  {r.admin_remarks && (
                    <div className="m-report-row">
                      <span className="m-report-label">Remarks</span>
                      <span className="m-report-val">{r.admin_remarks}</span>
                    </div>
                  )}
                </div>

                <div className="m-report-actions">
                  {r.status === 'Pending' && (
                    <button type="button" className="btn small" onClick={() => openReview(r)}>
                      Review
                    </button>
                  )}
                  {r.status !== 'Approved' && (
                    <button
                      type="button"
                      className={`btn small danger ${r.status !== 'Pending' ? 'm-report-full-btn' : ''}`}
                      onClick={() => handleDelete(r)}
                    >
                      Delete
                    </button>
                  )}
                  {r.status === 'Approved' && (
                    <span className="muted m-report-full-btn" style={{ textAlign: 'center', fontSize: 12.5, padding: '6px 0' }}>
                      ✓ Confirmed adoption record
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}