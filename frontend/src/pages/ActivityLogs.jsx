import { useEffect, useState } from 'react';
import api from '../api';
import EmptyState from '../components/EmptyState';

const MODULES = ['Users', 'Cats', 'Stray Reports', 'Adoption Requests', 'Reports'];
const MODULE_TABS = ['All', ...MODULES];
const EMPTY = { search: '', moduleName: '', from: '', to: '' };

const moduleBadgeStyle = (mod) => {
  switch (mod) {
    case 'Cats':
      return { background: '#D8F2E3', color: '#196B3B' };
    case 'Stray Reports':
      return { background: '#FFF0C2', color: '#7A5600' };
    case 'Adoption Requests':
      return { background: '#F5DDFF', color: '#6C238A' };
    case 'Reports':
      return { background: '#1E1C1A', color: '#F0B65A' };
    default:
      return { background: '#DCE8FF', color: '#1D4E9E' };
  }
};

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = async (f = filters) => {
    if (f.from && f.to && f.from > f.to) {
      setError('The "From" date must be before the "To" date.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/logs', { params: f });
      setLogs(res.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(EMPTY);
  }, []);

  const handleChange = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const handleTabSelect = (tab, el) => {
    const nextModule = tab === 'All' ? '' : tab;
    const nextFilters = { ...filters, moduleName: nextModule };
    setFilters(nextFilters);
    loadLogs(nextFilters);
    el?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  const reset = () => {
    setFilters(EMPTY);
    loadLogs(EMPTY);
  };

  const hasActiveFilters = Boolean(
    filters.search.trim() || filters.moduleName || filters.from || filters.to
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Shelter Operations</span>
          <h2>Activity Logs</h2>
        </div>
      </div>

      {/* Module Filter Pill Tabs */}
      <div className="status-tab-row" role="tablist" aria-label="Filter activity logs by module">
        {MODULE_TABS.map((tab) => {
          const isActive =
            (tab === 'All' && !filters.moduleName) || filters.moduleName === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`status-tab-pill ${isActive ? 'active' : ''}`}
              onClick={(e) => handleTabSelect(tab, e.currentTarget)}
            >
              <span>{tab}</span>
              {isActive && !loading && (
                <span className="status-tab-count">{logs.length}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search, Module & Date Range Filter Bar */}
      <div className="filter-bar">
        <input
          name="search"
          placeholder="Search user, action, or description..."
          value={filters.search}
          onChange={handleChange}
          onKeyDown={(e) => {
            if (e.key === 'Enter') loadLogs();
          }}
        />
        <select
          name="moduleName"
          value={filters.moduleName}
          onChange={handleChange}
          style={{ gridColumn: '1 / -1' }}
        >
          <option value="">All modules</option>
          {MODULES.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <label className="date-label">
          From
          <input type="date" name="from" value={filters.from} onChange={handleChange} />
        </label>
        <label className="date-label">
          To
          <input type="date" name="to" value={filters.to} onChange={handleChange} />
        </label>
        <button type="button" onClick={() => loadLogs()}>Apply</button>
        {hasActiveFilters && (
          <button type="button" className="secondary" onClick={reset}>Reset</button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p className="muted">Loading activity logs...</p>
      ) : logs.length === 0 ? (
        <EmptyState
          title="No activity logs found"
          subtitle={
            hasActiveFilters
              ? 'No audit trail entries matched your current search, module, or date filters.'
              : 'System logins, cat updates, stray report reviews, and adoption decisions will appear here.'
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="table-wrap desktop-only-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Module</th>
                  <th>Description</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="nowrap">{new Date(l.created_at).toLocaleString()}</td>
                    <td>
                      <strong>{l.user_name || '-'}</strong>
                      {l.role && (
                        <span className="muted" style={{ fontSize: 12 }}> ({l.role})</span>
                      )}
                    </td>
                    <td className="nowrap">{l.action}</td>
                    <td>
                      <span className="badge" style={moduleBadgeStyle(l.module)}>
                        {l.module}
                      </span>
                    </td>
                    <td>{l.description}</td>
                    <td className="nowrap muted">{l.ip_address || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (<= 768px) */}
          <div className="mobile-report-cards">
            {logs.map((l) => (
              <article key={l.id} className="m-report-card">
                <div className="m-report-head">
                  <div className="m-report-title-col">
                    <div className="m-report-top-line">
                      <span className="m-report-id">
                        {new Date(l.created_at).toLocaleString()}
                      </span>
                      <span className="badge" style={moduleBadgeStyle(l.module)}>
                        {l.module}
                      </span>
                    </div>
                    <h4 className="m-report-address">{l.action}</h4>
                    <div className="m-report-sub">
                      By <strong>{l.user_name || 'System'}</strong>
                      {l.role ? ` (${l.role})` : ''}
                    </div>
                  </div>
                </div>

                <div className="m-report-meta">
                  <div className="m-report-row">
                    <span className="m-report-label">Details</span>
                    <span className="m-report-val">{l.description || '-'}</span>
                  </div>
                  <div className="m-report-row">
                    <span className="m-report-label">IP Address</span>
                    <span className="m-report-val">{l.ip_address || '-'}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}