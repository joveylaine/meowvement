import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { getSavedCatAvatar } from '../components/CatAvatar';
import SuccessDialog from '../components/SuccessDialog';
import EmptyState from '../components/EmptyState';

const TYPES = [
  { key: 'cats', label: 'Cats' },
  { key: 'stray-reports', label: 'Stray Reports' },
  { key: 'adoption-requests', label: 'Adoption Requests' },
  { key: 'users', label: 'Users' },
  { key: 'activity-logs', label: 'Activity Logs' },
];

const EMPTY = { search: '', filter: '', from: '', to: '' };

const formatLabel = (col) => col.replace(/_/g, ' ');
const formatVal = (val) => (val === null || val === undefined || val === '' ? '-' : String(val));
const statusBadgeClass = (s) => `badge status-${String(s || '').replace(/\s+/g, '-').toLowerCase()}`;

export default function Reports() {
  const { user } = useAuth();
  const [type, setType] = useState('cats');
  const [filters, setFilters] = useState(EMPTY);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [successDialog, setSuccessDialog] = useState(null);

  const load = async (t = type, f = filters) => {
    if (f.from && f.to && f.from > f.to) {
      setError('The "From" date must be before the "To" date.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/reports/${t}`, { params: f });
      setReport(res.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setFilters(EMPTY);
    setReport(null);
    load(type, EMPTY);
  }, [type]);

  const handleChange = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const reset = () => {
    setFilters(EMPTY);
    load(type, EMPTY);
  };

  const hasActiveFilters = Boolean(filters.search.trim() || filters.filter || filters.from || filters.to);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get(`/reports/${type}/export`, { params: filters, responseType: 'blob' });
      const fileName = `meowvement-${type}-report-${new Date().toISOString().slice(0, 10)}.csv`;
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      const datasetLabel = TYPES.find((t) => t.key === type)?.label || 'Report';
      setSuccessDialog({
        eyebrow: 'CSV Download Ready',
        title: `${datasetLabel} Exported`,
        message: `Your file "${fileName}" has been downloaded to your device.`,
      });
    } catch (err) {
      setError('Could not export the report. Check your filters and try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <SuccessDialog
        dialog={successDialog}
        onClose={() => setSuccessDialog(null)}
        avatarId={getSavedCatAvatar(user?.id)}
        userName={user?.full_name || 'Admin'}
      />

      <div className="page-header">
        <div>
          <span className="dash-eyebrow">Shelter Operations</span>
          <h2>Reports</h2>
        </div>
        <button
          type="button"
          className="btn"
          onClick={exportCsv}
          disabled={exporting || !report || report.rows.length === 0}
        >
          {exporting ? 'Exporting...' : '↓ Export CSV'}
        </button>
      </div>

      {/* Report Dataset Pill Tabs */}
      <div className="status-tab-row" role="tablist" aria-label="Select report dataset">
        {TYPES.map((t) => {
          const isActive = type === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`status-tab-pill ${isActive ? 'active' : ''}`}
              onClick={(e) => {
                setType(t.key);
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
            >
              <span>{t.label}</span>
              {isActive && report && (
                <span className="status-tab-count">{report.rows.length}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search, Status/Role Filter & Date Range Bar */}
      <div className="filter-bar">
        <input
          name="search"
          placeholder={`Search ${TYPES.find((t) => t.key === type)?.label.toLowerCase()}...`}
          value={filters.search}
          onChange={handleChange}
          onKeyDown={(e) => {
            if (e.key === 'Enter') load();
          }}
        />
        <select name="filter" value={filters.filter} onChange={handleChange} style={{ gridColumn: '1 / -1' }}>
          <option value="">All ({report ? report.filterLabel : 'All'})</option>
          {report && report.filterOptions.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <label className="date-label">
          From
          <input type="date" name="from" value={filters.from} onChange={handleChange} />
        </label>
        <label className="date-label">
          To
          <input type="date" name="to" value={filters.to} onChange={handleChange} />
        </label>
        <button type="button" onClick={() => load()}>Apply</button>
        {hasActiveFilters && (
          <button type="button" className="secondary" onClick={reset}>Reset</button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {loading && !report ? (
        <p className="muted">Generating report...</p>
      ) : report && (
        <>
          <p className="muted" style={{ marginBottom: 12, fontSize: 13 }}>
            <strong>{report.title}:</strong> {report.rows.length} record(s). Preview shows up to 200 rows; CSV export includes up to 5,000.
          </p>

          {report.rows.length === 0 ? (
            <EmptyState
              title="No matching records"
              subtitle={
                hasActiveFilters
                  ? 'No records matched your current search or date range.'
                  : `No ${TYPES.find((t) => t.key === type)?.label.toLowerCase()} data recorded yet.`
              }
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="table-wrap desktop-only-table">
                <table className="data-table">
                  <thead>
                    <tr>
                      {report.columns.map((c) => (
                        <th key={c}>{formatLabel(c)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row, i) => (
                      <tr key={i}>
                        {report.columns.map((c) => (
                          <td key={c}>{formatVal(row[c])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List (<= 768px) */}
              <div className="mobile-report-cards">
                {report.rows.map((row, i) => {
                  const idCol = report.columns[0];
                  const titleCol = report.columns[1] || report.columns[0];
                  const statusCol = report.columns.find((c) => c.toLowerCase().includes('status'));
                  const metaCols = report.columns.slice(2).filter((c) => c !== statusCol);

                  return (
                    <article key={i} className="m-report-card">
                      <div className="m-report-head">
                        <div className="m-report-title-col">
                          <div className="m-report-top-line">
                            <span className="m-report-id">#{formatVal(row[idCol])}</span>
                            {statusCol && row[statusCol] && (
                              <span className={statusBadgeClass(row[statusCol])}>
                                {formatVal(row[statusCol])}
                              </span>
                            )}
                          </div>
                          <h4 className="m-report-address" style={{ textTransform: 'capitalize' }}>
                            {formatVal(row[titleCol])}
                          </h4>
                        </div>
                      </div>

                      {metaCols.length > 0 && (
                        <div className="m-report-meta">
                          {metaCols.map((c) => (
                            <div key={c} className="m-report-row">
                              <span className="m-report-label">{formatLabel(c)}</span>
                              <span className="m-report-val">{formatVal(row[c])}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}