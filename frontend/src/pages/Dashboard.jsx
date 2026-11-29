import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import CatHouseBanner from '../components/CatHouseBanner';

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

function CatInBoxIllustration() {
  return (
    <svg
      className="box-cat-svg"
      width="78"
      height="66"
      viewBox="0 0 88 74"
      fill="none"
      aria-hidden="true"
    >
      {/* Cat Head Peeking Out of Box */}
      <polygon points="27,26 29,11 39,21" fill="#1E1C1A" />
      <polygon points="61,26 59,11 49,21" fill="#1E1C1A" />
      <polygon points="29.5,24 30.8,15 37,21" fill="#F2A7A0" />
      <polygon points="58.5,24 57.2,15 51,21" fill="#F2A7A0" />
      <ellipse cx="44" cy="28" rx="17" ry="13" fill="#1E1C1A" />
      {/* Big Expressive Golden Eyes */}
      <circle cx="38" cy="27" r="2.7" fill="#F0B65A" />
      <circle cx="50" cy="27" r="2.7" fill="#F0B65A" />
      <circle cx="38.6" cy="26.3" r="1" fill="#1E1C1A" />
      <circle cx="50.6" cy="26.3" r="1" fill="#1E1C1A" />
      {/* Cute Pink Nose & Whiskers */}
      <polygon points="42.5,30.5 45.5,30.5 44,32.5" fill="#F2A7A0" />
      <line x1="23" y1="29" x2="31" y2="30" stroke="#7A7062" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="23" y1="32.5" x2="31" y2="32" stroke="#7A7062" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="57" y1="30" x2="65" y2="29" stroke="#7A7062" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="57" y1="32" x2="65" y2="32.5" stroke="#7A7062" strokeWidth="1.2" strokeLinecap="round" />

      {/* Cardboard Box Body */}
      <rect x="16" y="36" width="56" height="32" rx="4" fill="#D9A86C" stroke="#1E1C1A" strokeWidth="1.8" />
      {/* Open Box Flaps */}
      <polygon points="16,36 8,45 16,47" fill="#C48F52" stroke="#1E1C1A" strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points="72,36 80,45 72,47" fill="#C48F52" stroke="#1E1C1A" strokeWidth="1.6" strokeLinejoin="round" />
      {/* Little Paws Resting on Box Rim */}
      <ellipse cx="32" cy="36.5" rx="4.5" ry="3" fill="#2B2825" stroke="#1E1C1A" strokeWidth="1.4" />
      <ellipse cx="56" cy="36.5" rx="4.5" ry="3" fill="#2B2825" stroke="#1E1C1A" strokeWidth="1.4" />
      {/* Box Tape & Tiny Label */}
      <line x1="44" y1="36" x2="44" y2="48" stroke="#B67E3E" strokeWidth="3" />
      <rect x="23" y="52" width="16" height="9" rx="1.5" fill="#FFF9EE" stroke="#1E1C1A" strokeWidth="1.1" />
      <line x1="26" y1="55.5" x2="36" y2="55.5" stroke="#8C6D46" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="26" y1="58.5" x2="33" y2="58.5" stroke="#8C6D46" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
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
      {!isAdmin && <CatHouseBanner />}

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
          <div>
            <span className="dash-eyebrow" style={{ marginBottom: 2 }}>
              {isAdmin ? 'Live Queue' : 'Adoption Activity'}
            </span>
            <h3>{isAdmin ? 'Recent Adoption Requests' : 'My Recent Requests'}</h3>
          </div>
          <Link to={isAdmin ? '/admin/requests' : '/my-requests'} className="section-link">
            View all &rarr;
          </Link>
        </div>

        {data.recent.length === 0 ? (
          <div className="recent-empty-box humorous">
            <CatInBoxIllustration />
            <div className="recent-empty-copy">
              <span className="box-joke-tag">IF I FITS, I SITS</span>
              <strong>
                {isAdmin
                  ? 'The adoption inbox is emptier than a cardboard box!'
                  : 'No adoption requests in the box yet!'}
              </strong>
              <p className="muted" style={{ margin: '3px 0 0', fontSize: 13 }}>
                {isAdmin
                  ? 'All quiet on the purr-front. New adoption applications will pop up right here.'
                  : 'Our rescue cats are currently practicing their best "take me home" eyes whenever you are ready.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="recent-request-list">
            {data.recent.map((r) => (
              <Link
                key={r.id}
                to={isAdmin ? '/admin/requests' : '/my-requests'}
                className="recent-request-item"
              >
                <div className="recent-request-left">
                  <span className="recent-paw-circle" aria-hidden="true">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 5c-2.5 0-4.5 1-6 2.5L4 4v5.5C3.4 10.6 3 11.8 3 13c0 4.4 4 8 9 8s9-3.6 9-8c0-1.2-.4-2.4-1-3.5V4l-2 3.5C16.5 6 14.5 5 12 5z" />
                    </svg>
                  </span>
                  <div>
                    <strong className="recent-cat-title">{r.cat_name}</strong>
                    <span className="recent-cat-meta">
                      {isAdmin && r.requested_by ? `Requested by ${r.requested_by} • ` : 'Submitted '}
                      {new Date(r.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                <div className="recent-request-right">
                  <span className={badgeClass(r.status)}>{r.status}</span>
                  <span className="stat-arrow" aria-hidden="true">&rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}