import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function BalloonCat({ primary = '#F0B65A', stripe = '#FFF6E5', accent = '#C98A1E', fur = '#1E1C1A', size = 110 }) {
  return (
    <svg viewBox="0 0 140 190" width={size} height={Math.round(size * 1.35)}>
      <path
        d="M70 10 C25 10, 14 55, 42 105 L98 105 C126 55, 115 10, 70 10 Z"
        fill={primary}
        stroke={accent}
        strokeWidth="2.5"
      />
      <path
        d="M70 10 C46 10, 40 55, 56 105 L84 105 C100 55, 94 10, 70 10 Z"
        fill={stripe}
      />
      <path
        d="M70 10 C60 10, 58 55, 64 105 L76 105 C82 55, 80 10, 70 10 Z"
        fill={accent}
      />
      <line x1="48" y1="105" x2="54" y2="132" stroke="#7A5230" strokeWidth="2" />
      <line x1="92" y1="105" x2="86" y2="132" stroke="#7A5230" strokeWidth="2" />
      <circle cx="70" cy="122" r="12" fill={fur} />
      <polygon points="59,115 62,104 68,113" fill={fur} />
      <polygon points="72,113 78,104 81,115" fill={fur} />
      <circle cx="66" cy="121" r="1.8" fill="#F0B65A" />
      <circle cx="74" cy="121" r="1.8" fill="#F0B65A" />
      <polygon points="69,124 71,124 70,126" fill="#F5A3A3" />
      <rect x="50" y="130" width="40" height="24" rx="5" fill="#A86B32" stroke="#6E421B" strokeWidth="2" />
      <line x1="50" y1="138" x2="90" y2="138" stroke="#6E421B" strokeWidth="1.5" />
      <line x1="50" y1="146" x2="90" y2="146" stroke="#6E421B" strokeWidth="1.5" />
    </svg>
  );
}

function SoftCloud({ width = 180, opacity = 0.72 }) {
  return (
    <svg viewBox="0 0 220 80" width={width} height={Math.round(width * 0.36)} style={{ opacity }}>
      <path
        d="M42 66 H176 C195 66 208 54 208 39 C208 25 196 14 181 15 C175 5 163 0 150 2 C139 -6 121 -4 112 7 C103 1 90 2 82 10 C67 8 53 18 51 32 C34 33 22 44 22 54 C22 61 31 66 42 66 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function PawIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
      <ellipse cx="6.5" cy="8.5" rx="2" ry="2.7" transform="rotate(-15 6.5 8.5)" />
      <ellipse cx="10.3" cy="6" rx="1.9" ry="2.6" />
      <ellipse cx="14.2" cy="6.2" rx="1.9" ry="2.6" />
      <ellipse cx="17.8" cy="9" rx="2" ry="2.6" transform="rotate(15 17.8 9)" />
      <path d="M12 11.2c-3.1 0-5.6 2.2-5.6 4.7 0 1.6 1.2 2.6 2.7 2.6 1 0 1.9-.4 2.9-.4s1.9.4 2.9.4c1.5 0 2.7-1 2.7-2.6 0-2.5-2.5-4.7-5.6-4.7z" />
    </svg>
  );
}

const BALLOONS = [
  { id: 'b1', primary: '#F0B65A', stripe: '#FFF6E5', accent: '#C98A1E', fur: '#1E1C1A', size: 156 },
  { id: 'b2', primary: '#E07A42', stripe: '#FFF3E6', accent: '#A84A1A', fur: '#2B241E', size: 128 },
  { id: 'b3', primary: '#F5C469', stripe: '#FFFFFF', accent: '#D49222', fur: '#1E1C1A', size: 84 },
  { id: 'b4', primary: '#D98A3C', stripe: '#FDF2E3', accent: '#9E5814', fur: '#26211D', size: 142 },
  { id: 'b5', primary: '#E89B4C', stripe: '#FFF8EE', accent: '#B56B1E', fur: '#1E1C1A', size: 78 },
  { id: 'b6', primary: '#C97B4B', stripe: '#FFF4E8', accent: '#8F4B22', fur: '#2B241E', size: 112 },
];

export default function Landing() {
  const { user, logout } = useAuth();

  return (
    <div className="landing-page">
      {/* Golden-Amber Header with Upper-Left Logo & Borderless About Button */}
      <header className="landing-nav">
        <Link to="/" className="landing-brand">
          <img src="/logo.png" alt="Meowvement Logo" />
          <div className="landing-brand-text">
            <span className="brand-title">Meowvement</span>
            <span className="brand-sub">Rescue &amp; Adoption</span>
          </div>
        </Link>

        <div className="landing-nav-actions">
          <Link to="/about" className="nav-dropdown-btn" style={{ textDecoration: 'none' }}>
            About
          </Link>
          {user && (
            <button type="button" className="btn" onClick={logout}>
              Log out
            </button>
          )}
        </div>
      </header>

      {/* Sky Scene: Smooth SVG Clouds & Rising Hot Air Balloons */}
      <div className="cat-scene" aria-hidden="true">
        <div className="svg-cloud sc1"><SoftCloud width={190} opacity={0.62} /></div>
        <div className="svg-cloud sc2"><SoftCloud width={150} opacity={0.48} /></div>
        <div className="svg-cloud sc3"><SoftCloud width={220} opacity={0.42} /></div>
        <div className="svg-cloud sc4"><SoftCloud width={135} opacity={0.52} /></div>

        {BALLOONS.map((b) => (
          <div key={b.id} className={`balloon-rise ${b.id}`}>
            <BalloonCat
              primary={b.primary}
              stripe={b.stripe}
              accent={b.accent}
              fur={b.fur}
              size={b.size}
            />
          </div>
        ))}
      </div>

      {/* Main Hero */}
      <main className="landing-hero">
        <span className="hero-pill">Care for the Cats &bull; Rescue &bull; Rehome</span>
        <h1>Every Stray Deserves a Safe &amp; Loving Home</h1>
        <p className="hero-sub">
          Join our community movement to report stray cats in need, support shelter rescues,
          and connect rescued felines with caring forever families.
        </p>

        <div className="hero-cta">
          {user ? (
            <Link to="/dashboard" className="btn hero-btn">Open My Dashboard</Link>
          ) : (
            <>
              <Link to="/register" className="btn hero-btn">Sign up to Care</Link>
              <Link to="/login" className="btn white-btn hero-btn">Log in</Link>
            </>
          )}
        </div>

        <div className="hero-features">
          <div className="feature-card">
            <div className="feature-badge">
              <span>01</span>
              <PawIcon />
            </div>
            <h3>Report a Stray</h3>
            <p>Pinpoint stray sightings with photos and location details so shelter staff can respond quickly.</p>
          </div>
          <div className="feature-card">
            <div className="feature-badge">
              <span>02</span>
              <PawIcon />
            </div>
            <h3>Adopt a Rescued Cat</h3>
            <p>Browse healthy, vaccinated shelter cats and submit your adoption request online.</p>
          </div>
          <div className="feature-card">
            <div className="feature-badge">
              <span>03</span>
              <PawIcon />
            </div>
            <h3>Track Every Rescue</h3>
            <p>Follow real-time status updates from initial stray report to shelter care and adoption.</p>
          </div>
        </div>
      </main>

      {/* Single-Line Minimal Footer */}
      <footer className="landing-footer">
        <p>
          &copy; 2026 <strong>Meowvement</strong> &bull; Developed by Joveylaine P. De Guzman
        </p>
      </footer>
    </div>
  );
}