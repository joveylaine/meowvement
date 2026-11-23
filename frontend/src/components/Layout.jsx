import { NavLink, Outlet, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const adminMenu = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/admin/stray-reports', label: 'Manage Stray Reports' },
  { to: '/admin/cats', label: 'Manage Cats' },
  { to: '/admin/requests', label: 'Manage Requests' },
  { to: '/admin/users', label: 'Manage Users' },
  { to: '/admin/reports', label: 'Reports' },
  { to: '/admin/logs', label: 'Activity Logs' },
];

const clientMenu = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/cats', label: 'Browse Cats' },
  { to: '/report-stray', label: 'Report a Stray' },
  { to: '/my-reports', label: 'My Reports' },
  { to: '/my-requests', label: 'My Requests' },
  { to: '/profile', label: 'Profile' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const menu = user.role === 'admin' ? adminMenu : clientMenu;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/dashboard" className="brand">
          <img src="/logo.png" alt="" />
          <span>Meowvement</span>
        </Link>

        <nav>
          {menu.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <Link to="/terms">Terms and Conditions</Link>
          <button onClick={logout}>Log out</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <span>{user.full_name} ({user.role})</span>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}