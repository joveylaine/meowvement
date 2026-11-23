import { useEffect, useState } from 'react';
import api from '../api';
import { useDialog } from '../components/DialogProvider';

const TYPES = [
  { key: 'cats', label: 'Cats' },
  { key: 'stray-reports', label: 'Stray Reports' },
  { key: 'adoption-requests', label: 'Adoption Requests' },
  { key: 'users', label: 'Users' },
  { key: 'activity-logs', label: 'Activity Logs' },
];
const EMPTY = { search: '', filter: '', from: '', to: '' };

export default function Reports() {
  const { confirm, notify } = useDialog();
  const [type, setType] = useState('cats');
  const [filters, setFilters] = useState(EMPTY);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = async (t = type, f = filters) => {
    if (f.from && f.to && f.from > f.to) {
      setError('The "from" date must be before the "to" date');
      return;
    }
    try {
      setError('');
      const res = await api.get(`/reports/${t}`, { params: f });
      setReport(res.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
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

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get(`/reports/${type}/export`, { params: filters, responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meowvement-${type}-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Could not export the report. Check your filters and try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <h2>Reports</h2>

      <div className="tabs">
        {TYPES.map((t) => (
          <button key={t.key} className={type === t.key ? 'tab active' : 'tab'} onClick={() => setType(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <input name="search" placeholder="Search" value={filters.search} onChange={handleChange} />
        <select name="filter" value={filters.filter} onChange={handleChange}>
          <option value="">All ({report ? report.filterLabel : 'All'})</option>
          {report && report.filterOptions.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <label className="date-label">From <input type="date" name="from" value={filters.from} onChange={handleChange} /></label>
        <label className="date-label">To <input type="date" name="to" value={filters.to} onChange={handleChange} /></label>
        <button onClick={() => load()}>Apply</button>
        <button className="secondary" onClick={reset}>Reset</button>
        <button className="export-btn" onClick={exportCsv} disabled={exporting || !report || report.rows.length === 0}>
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {report && (
        <>
          <p className="muted">
            {report.title}: {report.rows.length} record(s). The preview shows up to 200 rows, and the CSV includes up to 5,000.
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {report.columns.map((c) => <th key={c}>{c.replace(/_/g, ' ')}</th>)}
                </tr>
              </thead>
              <tbody>
                {report.rows.length === 0 ? (
                  <tr><td colSpan="10">No records found</td></tr>
                ) : (
                  report.rows.map((row, i) => (
                    <tr key={i}>
                      {report.columns.map((c) => (
                        <td key={c}>{row[c] === null || row[c] === '' ? '-' : String(row[c])}</td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}