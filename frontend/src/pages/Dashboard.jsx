import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const badgeClass = (s) => `badge status-${s.replace(/\s+/g, '-').toLowerCase()}`;

function StatCard({ label, value, note, to, tone = 'cream' }) {
  return (
    <Link to={to} className={`stat-card tone-${tone}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-arrow" aria-hidden="true">&rarr;</span>
      </div>
      <span className="stat-value">{value}</span>
      <span className="stat-note">{note || '\u00A0'}</span>
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading dashboard...</p>;

  const c = data.cards;
  const isAdmin = data.role === 'admin';

  return (
    <div className="dash-wrap">
      <div className="dash-header">
        <div>
          <span className="dash-eyebrow">{isAdmin ? 'Overview & Operations' : 'Member Overview'}</span>
          <h2>{isAdmin ? 'Admin Dashboard' : 'My Dashboard'}</h2>
          <p className="muted" style={{ margin: 0 }}>Welcome back, {user.full_name}.</p>
        </div>

        <div className="dash-actions">
          {isAdmin ? (
            <>
              <Link to="/admin/stray-reports" className="btn secondary" style={{ textDecoration: 'none' }}>
                Review Strays
              </Link>
              <Link to="/admin/cats" className="btn" style={{ textDecoration: 'none' }}>
                + Manage Cats
              </Link>
            </>
          ) : (
            <>
              <Link to="/cats" className="btn secondary" style={{ textDecoration: 'none' }}>
                Browse Cats
              </Link>
              <Link to="/report-stray" className="btn" style={{ textDecoration: 'none' }}>
                + Report a Stray
              </Link>
            </>
          )}
        </div>
      </div>

      {isAdmin ? (
        <div className="card-grid admin-grid">
          <StatCard label="Stray Reports" value={c.strayReports} note={`${c.reportsAwaiting} awaiting review`} to="/admin/stray-reports" tone="gold" />
          <StatCard label="Cats in Care" value={c.catsInCare} note="Rescued or in shelter" to="/admin/cats" tone="cream" />
          <StatCard label="Available for Adoption" value={c.available} note="Open to requests" to="/admin/cats" tone="amber" />
          <StatCard label="Pending Requests" value={c.pendingRequests} note="Waiting for a decision" to="/admin/requests" tone="terracotta" />
          <StatCard label="Adopted" value={c.adopted} note="Found a forever home" to="/admin/cats" tone="cream" />
          <StatCard label="Registered Clients" value={c.totalClients} note="Active community members" to="/admin/users" tone="espresso" />
        </div>
      ) : (
        <div className="card-grid">
          <StatCard label="My Reports" value={c.myReports} note="Strays you reported" to="/my-reports" tone="gold" />
          <StatCard label="My Requests" value={c.myRequests} note={`${c.pendingRequests} pending`} to="/my-requests" tone="terracotta" />
          <StatCard label="Approved Requests" value={c.approvedRequests} note="Ready for rehoming" to="/my-requests" tone="amber" />
          <StatCard label="Available Cats" value={c.availableCats} note="Looking for a home" to="/cats" tone="cream" />
        </div>
      )}

      <div className="section-card">
        <div className="section-card-head">
          <h3>{isAdmin ? 'Recent Adoption Requests' : 'My Recent Requests'}</h3>
          <Link to={isAdmin ? '/admin/requests' : '/my-requests'} className="section-link">
            View all &rarr;
          </Link>
        </div>

        <div className="table-wrap" style={{ boxShadow: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Cat</th>
                {isAdmin && <th>Requested By</th>}
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.length === 0 ? (
                <tr><td colSpan={isAdmin ? 4 : 3} className="muted">No requests yet</td></tr>
              ) : (
                data.recent.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600, textTransform: 'capitalize' }}>{r.cat_name}</td>
                    {isAdmin && <td>{r.requested_by}</td>}
                    <td>{new Date(r.created_at).toLocaleDateString()}</td>
                    <td><span className={badgeClass(r.status)}>{r.status}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}