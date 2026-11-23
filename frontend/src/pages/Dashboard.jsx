import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useDialog } from '../components/DialogProvider';

const badgeClass = (s) => `badge status-${s.replace(/\s+/g, '-').toLowerCase()}`;

function StatCard({ label, value, note, to, color }) {
  return (
    <Link to={to} className={`stat-card ${color}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-note">{note || '\u00A0'}</span>
    </Link>
  );
}

export default function Dashboard() {
  const { confirm, notify } = useDialog();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading...</p>;

  const c = data.cards;
  const isAdmin = data.role === 'admin';

  return (
    <div>
      <h2>{isAdmin ? 'Admin Dashboard' : 'My Dashboard'}</h2>
      <p>Welcome, {user.full_name}.</p>

      {isAdmin ? (
        <div className="card-grid">
          <StatCard label="Stray Reports" value={c.strayReports} note={`${c.reportsAwaiting} awaiting review`} to="/admin/stray-reports" color="gold" />
          <StatCard label="Cats in Care" value={c.catsInCare} note="Rescued or in shelter" to="/admin/cats" color="blue" />
          <StatCard label="Available for Adoption" value={c.available} note="Open to requests" to="/admin/cats" color="green" />
          <StatCard label="Pending Requests" value={c.pendingRequests} note="Waiting for a decision" to="/admin/requests" color="amber" />
          <StatCard label="Adopted" value={c.adopted} note="Found a home" to="/admin/cats" color="purple" />
          <StatCard label="Registered Clients" value={c.totalClients} note="Total users" to="/admin/users" color="gray" />
        </div>
      ) : (
        <div className="card-grid">
          <StatCard label="My Reports" value={c.myReports} note="Strays you reported" to="/my-reports" color="gold" />
          <StatCard label="My Requests" value={c.myRequests} note={`${c.pendingRequests} pending`} to="/my-requests" color="amber" />
          <StatCard label="Approved Requests" value={c.approvedRequests} note="Congratulations!" to="/my-requests" color="green" />
          <StatCard label="Available Cats" value={c.availableCats} note="Looking for a home" to="/cats" color="blue" />
        </div>
      )}

      <h3>{isAdmin ? 'Recent Adoption Requests' : 'My Recent Requests'}</h3>
      <table className="data-table">
        <thead>
          <tr>
            <th>Cat</th>
            {isAdmin && <th>Requested by</th>}
            <th>Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {data.recent.length === 0 ? (
            <tr><td colSpan={isAdmin ? 4 : 3}>No requests yet</td></tr>
          ) : (
            data.recent.map((r) => (
              <tr key={r.id}>
                <td>{r.cat_name}</td>
                {isAdmin && <td>{r.requested_by}</td>}
                <td>{new Date(r.created_at).toLocaleDateString()}</td>
                <td><span className={badgeClass(r.status)}>{r.status}</span></td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}