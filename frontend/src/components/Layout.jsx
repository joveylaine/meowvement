import { useState, useEffect } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CatAvatar, {
  AVATAR_CHANGE_EVENT,
  getSavedCatAvatar,
} from './CatAvatar';

function NavIcon({ name }) {
  const props = { width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (name) {
    case 'dashboard':
      return <svg {...props}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></svg>;
    case 'stray':
      return <svg {...props}><path d="M12 21s-6-4.35-6-10a6 6 0 0 1 12 0c0 5.65-6 10-6 10z" /><circle cx="12" cy="11" r="2.2" /></svg>;
    case 'cats':
      return <svg {...props}><path d="M12 5c-2.5 0-4.5 1-6 2.5L4 4v5.5C3.4 10.6 3 11.8 3 13c0 4.4 4 8 9 8s9-3.6 9-8c0-1.2-.4-2.4-1-3.5V4l-2 3.5C16.5 6 14.5 5 12 5z" /></svg>;
    case 'requests':
      return <svg {...props}><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>;
    case 'users':
      return <svg {...props}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case 'reports':
      return <svg {...props}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>;
    case 'logs':
      return <svg {...props}><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 15" /></svg>;
    case 'plus':
      return <svg {...props}><circle cx="12" cy="12" r="9" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg>;
    case 'profile':
    default:
      return <svg {...props}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>;
  }
}

const adminMenu = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/stray-reports', label: 'Manage Stray Reports', icon: 'stray' },
  { to: '/admin/cats', label: 'Manage Cats', icon: 'cats' },
  { to: '/admin/requests', label: 'Manage Requests', icon: 'requests' },
  { to: '/admin/users', label: 'Manage Users', icon: 'users' },
  { to: '/admin/reports', label: 'Reports', icon: 'reports' },
  { to: '/admin/logs', label: 'Activity Logs', icon: 'logs' },
];

const clientMenu = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/cats', label: 'Browse Cats', icon: 'cats' },
  { to: '/report-stray', label: 'Report a Stray', icon: 'plus' },
  { to: '/my-reports', label: 'My Reports', icon: 'stray' },
  { to: '/my-requests', label: 'My Requests', icon: 'requests' },
  { to: '/profile', label: 'Profile', icon: 'profile' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatarId, setAvatarId] = useState(() => getSavedCatAvatar(user?.id));
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    setAvatarId(getSavedCatAvatar(user?.id));
  }, [user?.id]);

  useEffect(() => {
    const handleAvatarChange = (e) => {
      if (!e.detail || e.detail.userId === user?.id) {
        setAvatarId(getSavedCatAvatar(user?.id));
      }
    };
    const handleStorage = () => setAvatarId(getSavedCatAvatar(user?.id));

    window.addEventListener(AVATAR_CHANGE_EVENT, handleAvatarChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(AVATAR_CHANGE_EVENT, handleAvatarChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, [user?.id]);

  const isAdmin = user.role === 'admin';
  const menu = isAdmin ? adminMenu : clientMenu;
  const showBack = location.pathname !== '/dashboard';

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className={`app-shell ${isAdmin ? 'admin-theme' : ''}`}>
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-top-row">
          <Link to="/" className="brand">
            <img src="/logo.png" alt="Meowvement" />
            <div className="brand-text">
              <span>Meowvement</span>
              <small>Rescue &amp; Adoption</small>
            </div>
          </Link>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            &times;
          </button>
        </div>

        <div className="sidebar-section-label">
          {isAdmin ? 'Shelter Operations' : 'Community Portal'}
        </div>

        <nav>
          {menu.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              <NavIcon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <Link to="/about">About &amp; Terms</Link>
          <button type="button" onClick={logout}>Log out</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              style={{ padding: '8px 10px' }}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            {showBack && (
              <button
                type="button"
                className="mobile-menu-btn"
                onClick={handleBack}
                aria-label="Go back"
                style={{ padding: '8px 13px' }}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                <span>Back</span>
              </button>
            )}
          </div>

          <Link
            to="/profile"
            className="topbar-profile"
            style={{ textDecoration: 'none', color: 'inherit' }}
            title="View Profile"
          >
            <CatAvatar avatarId={avatarId} name={user.full_name} size={30} />
            <span className="topbar-user">{user.full_name}</span>
          </Link>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}