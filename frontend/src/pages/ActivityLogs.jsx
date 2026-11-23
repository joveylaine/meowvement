import { useEffect, useState } from 'react';
import api from '../api';
import { useDialog } from '../components/DialogProvider';

export default function ActivityLogs() {
  const { confirm, notify } = useDialog();
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({ search: '', moduleName: '', from: '', to: '' });

  const loadLogs = async (f = filters) => {
    const res = await api.get('/logs', { params: f });
    setLogs(res.data);
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleChange = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const reset = () => {
    const empty = { search: '', moduleName: '', from: '', to: '' };
    setFilters(empty);
    loadLogs(empty);
  };

  return (
    <div>
      <h2>Activity Logs</h2>

      <div className="filter-bar">
        <input name="search" placeholder="Search user, action, or description" value={filters.search} onChange={handleChange} />
        <select name="moduleName" value={filters.moduleName} onChange={handleChange}>
          <option value="">All modules</option>
          <option>Users</option>
          <option>Cats</option>
          <option>Stray Reports</option>
          <option>Adoption Requests</option>
          <option>Reports</option>
        </select>
        <input type="date" name="from" value={filters.from} onChange={handleChange} />
        <input type="date" name="to" value={filters.to} onChange={handleChange} />
        <button onClick={() => loadLogs()}>Apply</button>
        <button className="secondary" onClick={reset}>Reset</button>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            <th>Date and time</th>
            <th>User</th>
            <th>Action</th>
            <th>Module</th>
            <th>Description</th>
            <th>IP address</th>
          </tr>
        </thead>
        <tbody>
          {logs.length === 0 ? (
            <tr><td colSpan="6">No logs found</td></tr>
          ) : (
            logs.map((l) => (
              <tr key={l.id}>
                <td>{new Date(l.created_at).toLocaleString()}</td>
                <td>{l.user_name || '-'} {l.role ? `(${l.role})` : ''}</td>
                <td>{l.action}</td>
                <td>{l.module}</td>
                <td>{l.description}</td>
                <td>{l.ip_address}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}