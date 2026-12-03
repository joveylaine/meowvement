import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function useRevealOnScroll() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const checkPosition = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;

      if (rect.top <= vh * 0.86 && rect.bottom >= 40) {
        setVisible(true);
      } else if (rect.top >= vh - 10) {
        setVisible(false);
      }
    };

    checkPosition();
    window.addEventListener('scroll', checkPosition, { passive: true });
    window.addEventListener('resize', checkPosition, { passive: true });

    return () => {
      window.removeEventListener('scroll', checkPosition);
      window.removeEventListener('resize', checkPosition);
    };
  }, []);

  return [ref, visible];
}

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

function PawIcon({ size = 14 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <ellipse cx="6.5" cy="8.5" rx="2" ry="2.7" transform="rotate(-15 6.5 8.5)" />
      <ellipse cx="10.3" cy="6" rx="1.9" ry="2.6" />
      <ellipse cx="14.2" cy="6.2" rx="1.9" ry="2.6" />
      <ellipse cx="17.8" cy="9" rx="2" ry="2.6" transform="rotate(15 17.8 9)" />
      <path d="M12 11.2c-3.1 0-5.6 2.2-5.6 4.7 0 1.6 1.2 2.6 2.7 2.6 1 0 1.9-.4 2.9-.4s1.9.4 2.9.4c1.5 0 2.7-1 2.7-2.6 0-2.5-2.5-4.7-5.6-4.7z" />
    </svg>
  );
}

function FlipSymbol({ size = 14 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <polyline points="21 3 21 8 16 8" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      <polyline points="3 21 3 16 8 16" />
    </svg>
  );
}

function ChevronIcon({ direction = 'right', size = 18 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === 'left' ? (
        <polyline points="15 18 9 12 15 6" />
      ) : (
        <polyline points="9 18 15 12 9 6" />
      )}
    </svg>
  );
}

function SittingCardCat({ variant }) {
  if (variant === 'tabby') {
    return (
      <svg
        className="mv-card-cat-svg"
        viewBox="30 19 104 119"
        width="134"
        height="148"
        style={{ overflow: 'visible' }}
        aria-hidden="true"
      >
        <defs>
          <filter id="catShadowTabby" x="-20%" y="-20%" width="145%" height="145%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#5C3A18" floodOpacity="0.18" />
          </filter>
        </defs>

        <ellipse cx="80" cy="129" rx="37" ry="6" fill="rgba(92, 58, 24, 0.14)" />
        <ellipse cx="80" cy="129" rx="24" ry="3.8" fill="rgba(92, 58, 24, 0.21)" />

        <g filter="url(#catShadowTabby)">
          <path
            className="mv-cat-tail mv-tail-1"
            d="M102 122 C126 122, 134 103, 123 93"
            fill="none"
            stroke="#E58338"
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          <path
            d="M56 80 C47 98, 49 127, 66 128 L94 128 C111 127, 113 98, 104 80 Z"
            fill="#F2964B"
          />
          <ellipse cx="80" cy="107" rx="15" ry="17" fill="#FFF9F0" />
          <ellipse cx="80" cy="87" rx="17" ry="5.5" fill="rgba(168, 82, 22, 0.22)" />
          <path d="M52 102 H60 M51 111 H59 M100 102 H108 M101 111 H109" stroke="#C9641E" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="70" cy="126" rx="8.5" ry="5" fill="#FFFDF9" stroke="#E5D5BE" strokeWidth="1.2" />
          <ellipse cx="90" cy="126" rx="8.5" ry="5" fill="#FFFDF9" stroke="#E5D5BE" strokeWidth="1.2" />
          <path d="M54 50 L49 23 L72 37 Z" fill="#E58338" stroke="#E58338" strokeWidth="3" strokeLinejoin="round" />
          <path d="M106 50 L111 23 L88 37 Z" fill="#E58338" stroke="#E58338" strokeWidth="3" strokeLinejoin="round" />
          <path d="M57 46 L53 29 L68 38 Z" fill="#F7B3A6" />
          <path d="M103 46 L107 29 L92 38 Z" fill="#F7B3A6" />
          <ellipse cx="80" cy="61" rx="31" ry="26" fill="#F2964B" />
          <path d="M80 36 V43 M73 38 L75 43 M87 38 L85 43" stroke="#C9641E" strokeWidth="2.3" strokeLinecap="round" />
          <ellipse cx="80" cy="70" rx="13" ry="8.5" fill="#FFF9F0" />
          <circle cx="67" cy="59" r="5.2" fill="#2A221B" />
          <circle cx="93" cy="59" r="5.2" fill="#2A221B" />
          <circle cx="65.2" cy="57.2" r="2" fill="#FFFFFF" />
          <circle cx="91.2" cy="57.2" r="2" fill="#FFFFFF" />
          <ellipse cx="59" cy="66" rx="4" ry="2.4" fill="#F59B8C" opacity="0.65" />
          <ellipse cx="101" cy="66" rx="4" ry="2.4" fill="#F59B8C" opacity="0.65" />
          <ellipse cx="80" cy="66.5" rx="3.2" ry="2.2" fill="#F08A7E" />
          <path d="M74.5 71 Q77.5 74.5 80 71 Q82.5 74.5 85.5 71" fill="none" stroke="#4A3525" strokeWidth="1.9" strokeLinecap="round" />
          <g stroke="#B88B64" strokeWidth="1.5" strokeLinecap="round">
            <line x1="42" y1="63" x2="54" y2="64.5" />
            <line x1="41" y1="69" x2="53" y2="69" />
            <line x1="118" y1="63" x2="106" y2="64.5" />
            <line x1="119" y1="69" x2="107" y2="69" />
          </g>
        </g>
      </svg>
    );
  }

  if (variant === 'calico') {
    return (
      <svg
        className="mv-card-cat-svg"
        viewBox="30 19 104 119"
        width="134"
        height="148"
        style={{ overflow: 'visible' }}
        aria-hidden="true"
      >
        <defs>
          <filter id="catShadowCalico" x="-20%" y="-20%" width="145%" height="145%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#4A3828" floodOpacity="0.17" />
          </filter>
        </defs>

        <ellipse cx="80" cy="129" rx="37" ry="6" fill="rgba(74, 56, 40, 0.14)" />
        <ellipse cx="80" cy="129" rx="24" ry="3.8" fill="rgba(74, 56, 40, 0.21)" />

        <g filter="url(#catShadowCalico)">
          <path
            className="mv-cat-tail mv-tail-2"
            d="M102 122 C126 122, 134 103, 123 93"
            fill="none"
            stroke="#362F2A"
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          <path
            d="M56 80 C47 98, 49 127, 66 128 L94 128 C111 127, 113 98, 104 80 Z"
            fill="#FFFDF9"
            stroke="#E8DCC8"
            strokeWidth="1.4"
          />
          <path d="M52 97 C61 94, 66 105, 60 116 C54 118, 50 109, 52 97 Z" fill="#F09248" />
          <path d="M108 100 C99 98, 95 108, 101 118 C106 119, 110 110, 108 100 Z" fill="#362F2A" />
          <ellipse cx="80" cy="87" rx="17" ry="5.5" fill="rgba(130, 108, 84, 0.18)" />
          <ellipse cx="70" cy="126" rx="8.5" ry="5" fill="#FFFDF9" stroke="#E0D0B8" strokeWidth="1.3" />
          <ellipse cx="90" cy="126" rx="8.5" ry="5" fill="#FFFDF9" stroke="#E0D0B8" strokeWidth="1.3" />
          <path d="M54 50 L49 23 L72 37 Z" fill="#362F2A" stroke="#362F2A" strokeWidth="3" strokeLinejoin="round" />
          <path d="M106 50 L111 23 L88 37 Z" fill="#F09248" stroke="#F09248" strokeWidth="3" strokeLinejoin="round" />
          <path d="M57 46 L53 29 L68 38 Z" fill="#F7B3A6" />
          <path d="M103 46 L107 29 L92 38 Z" fill="#F7B3A6" />
          <ellipse cx="80" cy="61" rx="31" ry="26" fill="#FFFDF9" stroke="#E8DCC8" strokeWidth="1.4" />
          <path d="M51 48 C61 37, 74 42, 72 55 C63 59, 50 56, 51 48 Z" fill="#362F2A" />
          <path d="M109 49 C100 39, 88 43, 91 56 C100 60, 110 56, 109 49 Z" fill="#F09248" />
          <circle cx="67" cy="59" r="5.2" fill="#2A221B" />
          <circle cx="93" cy="59" r="5.2" fill="#2A221B" />
          <circle cx="65.2" cy="57.2" r="2" fill="#FFFFFF" />
          <circle cx="91.2" cy="57.2" r="2" fill="#FFFFFF" />
          <ellipse cx="59" cy="66" rx="4.2" ry="2.5" fill="#F7A79B" opacity="0.75" />
          <ellipse cx="101" cy="66" rx="4.2" ry="2.5" fill="#F7A79B" opacity="0.75" />
          <ellipse cx="80" cy="66.5" rx="3.2" ry="2.2" fill="#F08A7E" />
          <path d="M74.5 71 Q77.5 74.5 80 71 Q82.5 74.5 85.5 71" fill="none" stroke="#4A3525" strokeWidth="1.9" strokeLinecap="round" />
          <g stroke="#B8A99A" strokeWidth="1.5" strokeLinecap="round">
            <line x1="42" y1="63" x2="54" y2="64.5" />
            <line x1="41" y1="69" x2="53" y2="69" />
            <line x1="118" y1="63" x2="106" y2="64.5" />
            <line x1="119" y1="69" x2="107" y2="69" />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg
      className="mv-card-cat-svg"
      viewBox="30 19 104 119"
      width="134"
      height="148"
      style={{ overflow: 'visible' }}
      aria-hidden="true"
    >
      <defs>
        <filter id="catShadowSiamese" x="-20%" y="-20%" width="145%" height="145%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#4A3525" floodOpacity="0.18" />
        </filter>
      </defs>

      <ellipse cx="80" cy="129" rx="37" ry="6" fill="rgba(74, 53, 37, 0.14)" />
      <ellipse cx="80" cy="129" rx="24" ry="3.8" fill="rgba(74, 53, 37, 0.21)" />

      <g filter="url(#catShadowSiamese)">
        <path
          className="mv-cat-tail mv-tail-3"
          d="M102 122 C126 122, 134 103, 123 93"
          fill="none"
          stroke="#5C4433"
          strokeWidth="9.5"
          strokeLinecap="round"
        />
        <path
          d="M56 80 C47 98, 49 127, 66 128 L94 128 C111 127, 113 98, 104 80 Z"
          fill="#F4E6D2"
        />
        <ellipse cx="80" cy="87" rx="17" ry="5.5" fill="rgba(92, 68, 51, 0.20)" />
        <ellipse cx="70" cy="126" rx="8.5" ry="5" fill="#5C4433" />
        <ellipse cx="90" cy="126" rx="8.5" ry="5" fill="#5C4433" />
        <path d="M54 50 L49 23 L72 37 Z" fill="#5C4433" stroke="#5C4433" strokeWidth="3" strokeLinejoin="round" />
        <path d="M106 50 L111 23 L88 37 Z" fill="#5C4433" stroke="#5C4433" strokeWidth="3" strokeLinejoin="round" />
        <path d="M57 46 L53 29 L68 38 Z" fill="#D9A398" />
        <path d="M103 46 L107 29 L92 38 Z" fill="#D9A398" />
        <ellipse cx="80" cy="61" rx="31" ry="26" fill="#F4E6D2" />
        <ellipse cx="80" cy="63" rx="19" ry="15" fill="#5C4433" />
        <circle cx="68" cy="59" r="5.2" fill="#5BA8DC" />
        <circle cx="92" cy="59" r="5.2" fill="#5BA8DC" />
        <circle cx="68" cy="59" r="2.7" fill="#1E1B18" />
        <circle cx="92" cy="59" r="2.7" fill="#1E1B18" />
        <circle cx="66.3" cy="57.3" r="1.7" fill="#FFFFFF" />
        <circle cx="90.3" cy="57.3" r="1.7" fill="#FFFFFF" />
        <ellipse cx="80" cy="66.5" rx="3.2" ry="2.2" fill="#3B2B1E" />
        <path d="M74.5 71 Q77.5 74.5 80 71 Q82.5 74.5 85.5 71" fill="none" stroke="#F4E6D2" strokeWidth="1.8" strokeLinecap="round" />
        <g stroke="#B8A48E" strokeWidth="1.5" strokeLinecap="round">
          <line x1="42" y1="63" x2="54" y2="64.5" />
          <line x1="41" y1="69" x2="53" y2="69" />
          <line x1="118" y1="63" x2="106" y2="64.5" />
          <line x1="119" y1="69" x2="107" y2="69" />
        </g>
      </g>
    </svg>
  );
}

function CursorCatFace() {
  const faceRef = useRef(null);
  const [look, setLook] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!faceRef.current) return;
      const rect = faceRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const angle = Math.atan2(dy, dx);
      const distance = Math.min(Math.hypot(dx, dy) / 28, 7.5);
      setLook({
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div
      ref={faceRef}
      style={{
        width: '100%',
        maxWidth: 270,
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
      aria-label="Interactive cat illustration following your cursor"
    >
      <svg
        className="mv-cursor-cat-svg"
        viewBox="0 0 240 220"
        width="250"
        height="230"
        style={{ overflow: 'visible' }}
      >
        <defs>
          <radialGradient id="cursorBadgeGrad" cx="42%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFF9EC" />
            <stop offset="72%" stopColor="#FFF0D1" />
            <stop offset="100%" stopColor="#F8DFB0" />
          </radialGradient>
          <filter id="cursorBadgeShadow" x="-20%" y="-20%" width="145%" height="145%">
            <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#6E4B18" floodOpacity="0.16" />
          </filter>
          <radialGradient id="cursorFurGrad" cx="45%" cy="34%" r="65%">
            <stop offset="0%" stopColor="#35302B" />
            <stop offset="68%" stopColor="#26221E" />
            <stop offset="100%" stopColor="#191613" />
          </radialGradient>
          <filter id="cursorHeadShadow" x="-20%" y="-20%" width="145%" height="145%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#1A130A" floodOpacity="0.28" />
          </filter>
          <clipPath id="cursorLeftEyeClip">
            <ellipse cx="90" cy="115" rx="18" ry="19" />
          </clipPath>
          <clipPath id="cursorRightEyeClip">
            <ellipse cx="150" cy="115" rx="18" ry="19" />
          </clipPath>
        </defs>

        <circle
          cx="120"
          cy="118"
          r="94"
          fill="url(#cursorBadgeGrad)"
          stroke="#F0C26B"
          strokeWidth="2.5"
          filter="url(#cursorBadgeShadow)"
        />

        <ellipse
          cx="120"
          cy="134"
          rx="70"
          ry="58"
          fill="rgba(162, 110, 32, 0.18)"
          style={{
            transform: `translate(${look.x * 0.25}px, ${look.y * 0.2}px)`,
            transition: 'transform 0.08s ease-out',
          }}
        />

        <g
          filter="url(#cursorHeadShadow)"
          style={{
            transform: `translate(${look.x * 0.45}px, ${look.y * 0.35}px) rotate(${look.x * 0.6}deg)`,
            transformOrigin: '120px 124px',
            transition: 'transform 0.08s ease-out',
          }}
        >
          <path
            d="M58 95 L48 34 L94 64 Z"
            fill="#24201C"
            stroke="#1A1714"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M182 95 L192 34 L146 64 Z"
            fill="#24201C"
            stroke="#1A1714"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          <path d="M64 86 L57 48 L86 67 Z" fill="#F2A399" />
          <path d="M64 86 L61 73 L86 67 Z" fill="rgba(145, 62, 54, 0.25)" />
          <path d="M176 86 L183 48 L154 67 Z" fill="#F2A399" />
          <path d="M176 86 L179 73 L154 67 Z" fill="rgba(145, 62, 54, 0.25)" />

          <ellipse
            cx="120"
            cy="124"
            rx="72"
            ry="62"
            fill="url(#cursorFurGrad)"
            stroke="#1A1714"
            strokeWidth="3"
          />

          <ellipse cx="120" cy="149" rx="34" ry="23" fill="#EAE0CE" />
          <ellipse cx="120" cy="147.5" rx="33.5" ry="21.5" fill="#FFFDF9" />
          <ellipse cx="120" cy="134" rx="18" ry="5" fill="rgba(155, 136, 110, 0.16)" />

          <ellipse cx="90" cy="117" rx="19.5" ry="20.5" fill="rgba(10, 8, 6, 0.45)" />
          <ellipse cx="150" cy="117" rx="19.5" ry="20.5" fill="rgba(10, 8, 6, 0.45)" />

          <ellipse cx="90" cy="115" rx="18" ry="19" fill="#F5B841" stroke="#1A1714" strokeWidth="2.2" />
          <ellipse cx="150" cy="115" rx="18" ry="19" fill="#F5B841" stroke="#1A1714" strokeWidth="2.2" />

          <g
            style={{
              transform: `translate(${look.x}px, ${look.y}px)`,
              transition: 'transform 0.06s ease-out',
            }}
          >
            <ellipse cx="90" cy="115" rx="7.5" ry="11.5" fill="#171412" />
            <ellipse cx="150" cy="115" rx="7.5" ry="11.5" fill="#171412" />
            <circle cx="86.5" cy="110.5" r="3.2" fill="#FFFFFF" />
            <circle cx="146.5" cy="110.5" r="3.2" fill="#FFFFFF" />
            <circle cx="93.5" cy="119" r="1.5" fill="#FFFFFF" opacity="0.85" />
            <circle cx="153.5" cy="119" r="1.5" fill="#FFFFFF" opacity="0.85" />
          </g>

          <ellipse
            cx="90"
            cy="97"
            rx="21"
            ry="9"
            fill="rgba(120, 74, 12, 0.24)"
            clipPath="url(#cursorLeftEyeClip)"
          />
          <ellipse
            cx="150"
            cy="97"
            rx="21"
            ry="9"
            fill="rgba(120, 74, 12, 0.24)"
            clipPath="url(#cursorRightEyeClip)"
          />

          <path d="M113 138.5 H127 L120 146.5 Z" fill="rgba(140, 118, 94, 0.35)" />
          <path d="M113 137 H127 L120 145 Z" fill="#F29389" />

          <path
            d="M107 150 C112 156, 118 155, 120 148 C122 155, 128 156, 133 150"
            fill="none"
            stroke="#26221E"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          <g stroke="#6E6257" strokeWidth="2" strokeLinecap="round">
            <line x1="34" y1="128" x2="72" y2="133" />
            <line x1="30" y1="142" x2="70" y2="142" />
            <line x1="36" y1="156" x2="72" y2="150" />
            <line x1="206" y1="128" x2="168" y2="133" />
            <line x1="210" y1="142" x2="170" y2="142" />
            <line x1="204" y1="156" x2="168" y2="150" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function TrainLocomotive() {
  return (
    <div className="mv-train-engine" aria-hidden="true">
      <svg viewBox="0 0 255 210" width="248" height="204" style={{ display: 'block', overflow: 'visible' }}>
        <circle className="mv-smoke mv-smoke-1" cx="62" cy="30" r="10" fill="rgba(255, 255, 255, 0.88)" />
        <circle className="mv-smoke mv-smoke-2" cx="85" cy="16" r="13" fill="rgba(255, 255, 255, 0.72)" />
        <circle className="mv-smoke mv-smoke-3" cx="114" cy="6" r="15" fill="rgba(255, 255, 255, 0.50)" />

        <path d="M50 82 L44 46 H78 L72 82 Z" fill="#2A241E" />
        <rect x="40" y="40" width="42" height="8" rx="4" fill="#E69D24" />

        <path d="M94 82 C94 62, 122 62, 122 82 Z" fill="#F0B65A" stroke="#A86912" strokeWidth="2.5" />

        <rect x="36" y="80" width="112" height="84" rx="16" fill="#D97B34" stroke="#8F4814" strokeWidth="3" />
        <rect x="36" y="114" width="112" height="11" fill="#F5C469" />
        <rect x="36" y="142" width="112" height="7" fill="#8F4814" opacity="0.35" />

        <circle cx="33" cy="112" r="11" fill="#FFF7D6" stroke="#A86912" strokeWidth="3" />
        <circle cx="30" cy="109" r="3.5" fill="#FFFFFF" />

        <rect x="134" y="42" width="98" height="122" rx="14" fill="#C45828" stroke="#7A3112" strokeWidth="3" />
        <path d="M124 46 Q183 24 242 46 Z" fill="#2A241E" />
        <rect x="128" y="45" width="110" height="5" rx="2.5" fill="#E69D24" />

        <rect x="150" y="60" width="66" height="48" rx="12" fill="#FFF8E7" stroke="#E69D24" strokeWidth="3" />
        <polygon points="168,88 172,72 180,84" fill="#26221E" />
        <polygon points="198,88 194,72 186,84" fill="#26221E" />
        <circle cx="183" cy="92" r="15" fill="#26221E" />
        <circle cx="178" cy="91" r="2.4" fill="#F5B841" />
        <circle cx="188" cy="91" r="2.4" fill="#F5B841" />
        <ellipse cx="183" cy="97" rx="6" ry="4" fill="#FFFDF9" />

        <rect x="148" y="122" width="70" height="22" rx="8" fill="#FFF3D6" stroke="#D98A2B" strokeWidth="2" />
        <circle cx="183" cy="133" r="5" fill="#E69D24" />

        <polygon points="36,164 10,192 40,192" fill="#2A241E" />
        <line x1="22" y1="179" x2="38" y2="179" stroke="#E69D24" strokeWidth="2.5" />

        <rect x="30" y="160" width="208" height="16" rx="7" fill="#2A241E" />
        <rect x="236" y="164" width="18" height="8" rx="4" fill="#6E4726" />

        <g className="mv-wheel" style={{ transformOrigin: '64px 190px' }}>
          <circle cx="64" cy="190" r="19" fill="#2A241E" stroke="#E69D24" strokeWidth="3.5" />
          <circle cx="64" cy="190" r="6" fill="#F5C469" />
          <line x1="64" y1="171" x2="64" y2="209" stroke="#E69D24" strokeWidth="2.2" />
          <line x1="45" y1="190" x2="83" y2="190" stroke="#E69D24" strokeWidth="2.2" />
        </g>

        <g className="mv-wheel" style={{ transformOrigin: '116px 190px' }}>
          <circle cx="116" cy="190" r="19" fill="#2A241E" stroke="#E69D24" strokeWidth="3.5" />
          <circle cx="116" cy="190" r="6" fill="#F5C469" />
          <line x1="116" y1="171" x2="116" y2="209" stroke="#E69D24" strokeWidth="2.2" />
          <line x1="97" y1="190" x2="135" y2="190" stroke="#E69D24" strokeWidth="2.2" />
        </g>

        <g className="mv-wheel" style={{ transformOrigin: '190px 186px' }}>
          <circle cx="190" cy="186" r="23" fill="#2A241E" stroke="#E69D24" strokeWidth="4" />
          <circle cx="190" cy="186" r="7.5" fill="#F5C469" />
          <line x1="190" y1="163" x2="190" y2="209" stroke="#E69D24" strokeWidth="2.5" />
          <line x1="167" y1="186" x2="213" y2="186" stroke="#E69D24" strokeWidth="2.5" />
        </g>
      </svg>
    </div>
  );
}

function TrainCarriage({ cat }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="mv-train-car-wrap">
      <div className="mv-coupling" aria-hidden="true" />

      <figure className="mv-train-car">
        <div className="mv-car-roof" aria-hidden="true" />

        <div className="mv-car-body">
          <div className="mv-car-window">
            {imgFailed ? (
              <div className="mv-car-fallback">
                <SittingCardCat variant={cat.fallbackVariant} />
              </div>
            ) : (
              <img
                src={cat.image}
                alt={cat.name}
                loading="eager"
                decoding="async"
                onError={() => setImgFailed(true)}
              />
            )}
          </div>

          <figcaption className="mv-car-nameplate">
            <span>{cat.name}</span>
          </figcaption>
        </div>

        <div className="mv-car-chassis" aria-hidden="true">
          <span className="mv-car-wheel mv-wheel" />
          <span className="mv-car-wheel mv-wheel" />
        </div>
      </figure>
    </div>
  );
}

function TrainCaboose() {
  return (
    <div className="mv-train-car-wrap" aria-hidden="true">
      <div className="mv-coupling" />
      <div className="mv-caboose">
        <div className="mv-caboose-cupola" />
        <div className="mv-caboose-roof" />
        <div className="mv-caboose-body">
          <div className="mv-caboose-window">
            <PawIcon size={20} />
          </div>
        </div>
        <div className="mv-car-chassis mv-caboose-chassis">
          <span className="mv-car-wheel mv-wheel" />
          <span className="mv-car-wheel mv-wheel" />
        </div>
      </div>
    </div>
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

const FLIP_CARDS = [
  {
    num: '01',
    variant: 'tabby',
    title: 'Report a Stray',
    description: 'Pinpoint stray sightings with photos and location details so shelter staff can respond quickly.',
  },
  {
    num: '02',
    variant: 'calico',
    title: 'Adopt a Rescued Cat',
    description: 'Browse healthy, vaccinated shelter cats and submit your adoption request online.',
  },
  {
    num: '03',
    variant: 'siamese',
    title: 'Track Every Rescue',
    description: 'Follow real-time status updates from initial stray report to shelter care and adoption.',
  },
];

const RESCUE_CAT_PHOTOS = [
  {
    name: 'Marmalade',
    image: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=500&q=80',
    fallbackVariant: 'tabby',
  },
  {
    name: 'Patches',
    image: 'https://images.unsplash.com/photo-1519052537078-e6302a4968d4?auto=format&fit=crop&w=500&q=80',
    fallbackVariant: 'calico',
  },
  {
    name: 'Mochi',
    image: 'https://images.unsplash.com/photo-1513360371669-4adf3dd7dff8?auto=format&fit=crop&w=500&q=80',
    fallbackVariant: 'siamese',
  },
  {
    name: 'Biscuit',
    image: 'https://images.unsplash.com/photo-1592194996308-7b43878e84a6?auto=format&fit=crop&w=500&q=80',
    fallbackVariant: 'tabby',
  },
  {
    name: 'Cleo',
    image: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=500&q=80',
    fallbackVariant: 'calico',
  },
];

export default function Landing() {
  const { user, logout } = useAuth();
  const [flipped, setFlipped] = useState({});
  const [activeSlide, setActiveSlide] = useState(0);
  const featuresRef = useRef(null);
  const [aboutRef, aboutVisible] = useRevealOnScroll();
  const [galleryHeaderRef, galleryHeaderVisible] = useRevealOnScroll();
  const [ctaRef, ctaVisible] = useRevealOnScroll();

  const toggleCard = (num) => {
    setFlipped((prev) => ({ ...prev, [num]: !prev[num] }));
  };

  const clearSelectionAndFocus = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const sel = window.getSelection?.();
    if (sel && sel.rangeCount > 0) {
      sel.removeAllRanges();
    }
  };

  const getSlideStride = (el) => {
    if (!el) return 0;
    const styles = window.getComputedStyle(el);
    const gap = parseFloat(styles.columnGap || styles.gap || '0') || 0;
    return el.clientWidth + gap;
  };

  const handleFeaturesScroll = () => {
    const el = featuresRef.current;
    const stride = getSlideStride(el);
    if (!el || stride === 0) return;
    const nextIndex = Math.round(el.scrollLeft / stride);
    const bounded = Math.max(0, Math.min(FLIP_CARDS.length - 1, nextIndex));
    if (bounded !== activeSlide) {
      setActiveSlide(bounded);
    }
  };

  const scrollToCard = (index, e) => {
    clearSelectionAndFocus(e);
    if (index < 0 || index >= FLIP_CARDS.length) return;
    const el = featuresRef.current;
    const stride = getSlideStride(el);
    if (el && stride > 0) {
      el.scrollTo({ left: index * stride, behavior: 'smooth' });
    }
    setActiveSlide(index);
  };

  return (
    <div className="landing-page">
      <style>{`
        html {
          scroll-behavior: smooth;
        }
        .landing-page {
          width: 100%;
          overflow-x: hidden;
        }
        .mv-hero-sky-zone {
          position: relative;
          width: 100%;
          overflow: hidden;
        }
        .landing-nav {
          position: relative;
          z-index: 10;
        }
        .landing-nav-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .mv-nav-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 8px 18px;
          border-radius: 999px;
          font-size: 13.5px;
          font-weight: 700;
          line-height: 1;
          text-decoration: none;
          cursor: pointer;
          user-select: none;
          -webkit-user-select: none;
          transition: transform 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
        }
        .mv-nav-pill-light {
          background: #FFFDF8;
          color: #2A241E;
          border: 1.5px solid rgba(42, 36, 30, 0.12);
          box-shadow: 0 3px 10px rgba(61, 44, 24, 0.08);
        }
        .mv-nav-pill-light:hover {
          background: #FFFFFF;
          transform: translateY(-1px);
        }
        .mv-nav-pill-dark {
          background: #2A241E;
          color: #FFFDF8;
          border: 1.5px solid #2A241E;
          box-shadow: 0 4px 12px rgba(42, 36, 30, 0.18);
        }
        .mv-nav-pill-dark:hover {
          background: #3D352E;
          transform: translateY(-1px);
        }

        .cat-scene {
          position: absolute !important;
          top: 74px !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          height: auto !important;
          overflow: hidden !important;
          pointer-events: none !important;
          z-index: 1 !important;
          -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 7%, #000 88%, transparent 100%);
          mask-image: linear-gradient(to bottom, transparent 0%, #000 7%, #000 88%, transparent 100%);
        }

        @keyframes mvCloudDriftRight {
          0%, 100% { transform: translate3d(-14px, 0, 0); }
          50% { transform: translate3d(22px, 0, 0); }
        }
        @keyframes mvCloudDriftLeft {
          0%, 100% { transform: translate3d(18px, 0, 0); }
          50% { transform: translate3d(-20px, 0, 0); }
        }
        .svg-cloud.sc1 {
          animation: mvCloudDriftRight 16s ease-in-out infinite !important;
        }
        .svg-cloud.sc2 {
          animation: mvCloudDriftLeft 19s ease-in-out infinite !important;
        }
        .svg-cloud.sc3 {
          animation: mvCloudDriftRight 22s ease-in-out infinite !important;
        }
        .svg-cloud.sc4 {
          animation: mvCloudDriftLeft 17s ease-in-out infinite !important;
        }
        .mv-extra-cloud {
          position: absolute;
          pointer-events: none;
        }
        .mv-cloud-5 {
          top: 7%;
          left: 34%;
          animation: mvCloudDriftRight 15s ease-in-out infinite;
        }
        .mv-cloud-6 {
          top: 21%;
          right: 6%;
          animation: mvCloudDriftLeft 18s ease-in-out infinite;
        }
        .mv-cloud-7 {
          top: 37%;
          left: 4%;
          animation: mvCloudDriftRight 20s ease-in-out infinite;
        }
        .mv-cloud-8 {
          top: 45%;
          right: 14%;
          animation: mvCloudDriftLeft 16s ease-in-out infinite;
        }
        .mv-cloud-9 {
          bottom: 16%;
          left: 16%;
          animation: mvCloudDriftRight 19s ease-in-out infinite;
        }
        .mv-cloud-10 {
          bottom: 10%;
          right: 24%;
          animation: mvCloudDriftLeft 17s ease-in-out infinite;
        }

        /* Balanced Full-Viewport Hero */
        .landing-hero {
          position: relative;
          z-index: 3;
          min-height: calc(100vh - 74px);
          width: 100% !important;
          max-width: 1120px !important;
          margin: 0 auto !important;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 18px 32px 34px !important;
          box-sizing: border-box;
        }
        .landing-hero .hero-pill {
          font-size: 13px !important;
          padding: 7px 18px !important;
          margin-bottom: 14px !important;
          background: rgba(255, 253, 248, 0.94) !important;
          box-shadow: 0 4px 14px rgba(61, 44, 24, 0.08);
        }
        .landing-hero h1 {
          font-size: clamp(32px, 4.1vw, 50px) !important;
          line-height: 1.13 !important;
          max-width: 800px !important;
          margin-bottom: 14px !important;
          color: #231D17 !important;
        }
        .landing-hero .hero-sub {
          font-size: 16.5px !important;
          line-height: 1.6 !important;
          max-width: 650px !important;
          margin-bottom: 22px !important;
          color: #3B2E21 !important;
          font-weight: 500;
        }
        .landing-hero .hero-cta {
          gap: 14px !important;
          margin-bottom: 28px !important;
          user-select: none;
          -webkit-user-select: none;
        }
        .landing-hero .hero-btn {
          font-size: 15px !important;
          padding: 12px 28px !important;
          border-radius: 14px !important;
          box-shadow: 0 8px 20px rgba(61, 44, 24, 0.14);
          user-select: none;
          -webkit-user-select: none;
          -webkit-touch-callout: none;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        .landing-hero .hero-btn:focus {
          outline: none;
        }
        @media (hover: none) {
          .landing-hero .hero-btn:hover {
            background: var(--gold) !important;
            color: var(--black) !important;
            transform: none !important;
          }
          .landing-hero .hero-btn.white-btn:hover {
            background: var(--white) !important;
            color: var(--black) !important;
          }
        }
        .mv-features-carousel {
          width: 100%;
          max-width: 1040px;
          position: relative;
          user-select: none;
          -webkit-user-select: none;
        }
        .landing-hero .hero-features {
          width: 100% !important;
          max-width: 1040px !important;
          display: grid !important;
          grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          gap: 24px !important;
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
        .landing-hero .hero-features::before,
        .landing-hero .hero-features::after {
          display: none !important;
          content: none !important;
        }
        .mv-carousel-arrow,
        .mv-carousel-dots {
          display: none;
        }

        /* Hero Bottom Wave Transition */
        .mv-hero-bottom-wave {
          position: relative;
          z-index: 3;
          display: block;
          width: 100%;
          height: 36px;
          margin-bottom: -1px;
        }

        /* Bi-Directional Scroll-Reveal for Text & Cards */
        .mv-reveal {
          opacity: 0;
          transform: translate3d(0, 22px, 0);
          transition: opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1),
                      transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
          will-change: opacity, transform;
        }
        .mv-reveal.is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
        }

        @keyframes mvTailWag {
          0%, 100% {
            transform: rotate(-8deg);
          }
          50% {
            transform: rotate(12deg);
          }
        }
        .mv-cat-tail {
          transform-box: view-box;
          transform-origin: 102px 122px;
          animation: mvTailWag 2.1s ease-in-out infinite;
        }
        .mv-tail-2 {
          animation-delay: -0.7s;
          animation-duration: 2.4s;
        }
        .mv-tail-3 {
          animation-delay: -1.3s;
          animation-duration: 1.95s;
        }
        .mv-flip-scene {
          perspective: 1100px;
          height: 248px;
          cursor: pointer;
          user-select: none;
          -webkit-user-select: none;
          outline: none;
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
        .mv-flip-scene::before,
        .mv-flip-scene::after,
        .mv-flip-inner::before,
        .mv-flip-inner::after {
          display: none !important;
          content: none !important;
        }
        .mv-flip-scene:focus-visible .mv-flip-face {
          outline: 2.5px solid #D98A1E;
          outline-offset: 2px;
        }
        .mv-flip-inner {
          position: relative;
          width: 100%;
          height: 100%;
          transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
          transform-style: preserve-3d;
          background: transparent !important;
          box-shadow: none !important;
        }
        .mv-flip-scene.is-flipped .mv-flip-inner {
          transform: rotateY(180deg);
        }
        .mv-flip-face {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          border-radius: 22px;
          border: 1.5px solid rgba(255, 255, 255, 0.92) !important;
          box-shadow: 0 10px 24px rgba(61, 44, 24, 0.12), 0 2px 6px rgba(61, 44, 24, 0.05) !important;
          padding: 15px 18px 16px;
          display: flex;
          flex-direction: column;
          transition: box-shadow 0.2s ease, transform 0.2s ease;
        }
        .mv-flip-face::before,
        .mv-flip-face::after {
          display: none !important;
          content: none !important;
        }
        .mv-flip-scene:hover .mv-flip-face {
          box-shadow: 0 14px 30px rgba(61, 44, 24, 0.16), 0 4px 10px rgba(61, 44, 24, 0.06) !important;
        }
        .mv-flip-front {
          background: #FFFDF8 !important;
          align-items: center;
          justify-content: space-between;
          text-align: center;
        }
        .mv-flip-front-top {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .mv-flip-icon-pill {
          width: 28px;
          height: 28px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #B87B24;
          background: #FFF6E5;
          border: 1px solid rgba(217, 138, 30, 0.25);
          transition: transform 0.25s ease, background 0.2s ease;
        }
        .mv-flip-scene:hover .mv-flip-icon-pill {
          transform: rotate(90deg);
          background: #FFEDC7;
        }
        .mv-card-front-label {
          margin: 0;
          font-size: 15.5px;
          font-weight: 800;
          color: #231D17;
          letter-spacing: -0.01em;
        }
        .mv-flip-back {
          background: #FFFDF8 !important;
          transform: rotateY(180deg);
          text-align: left;
          justify-content: space-between;
          padding: 18px 20px;
        }
        .mv-flip-back h3 {
          margin: 12px 0 8px;
          font-size: 18px;
          color: #1E1C1A;
        }
        .mv-flip-back p {
          margin: 0;
          font-size: 14px;
          line-height: 1.58;
          color: #4D4136;
        }

        /* About Section */
        .landing-about-wrap {
          width: 100%;
          background: #FFFDF8;
          padding: 56px 24px 52px;
          position: relative;
          z-index: 3;
        }
        .landing-about-inner {
          max-width: 980px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: minmax(220px, 280px) 1fr;
          gap: 36px;
          align-items: center;
        }
        .landing-about-copy {
          text-align: left;
        }
        .landing-about-eyebrow {
          display: inline-block;
          font-size: 11.5px;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #C4821A;
          margin-bottom: 8px;
        }
        .landing-about-copy h2 {
          margin: 0 0 14px;
          font-size: clamp(24px, 3vw, 32px);
          line-height: 1.2;
          color: #1E1C1A;
        }
        .landing-about-copy p {
          margin: 0 0 14px;
          font-size: 15px;
          line-height: 1.65;
          color: #4D4136;
        }
        .mv-impact-row {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          margin: 20px 0 6px;
        }
        .mv-impact-pill {
          background: #FFF6E5;
          border: 1px solid rgba(217, 138, 30, 0.24);
          border-radius: 14px;
          padding: 12px 14px;
        }
        .mv-impact-pill strong {
          display: block;
          font-size: 20px;
          color: #C4821A;
          line-height: 1.15;
        }
        .mv-impact-pill span {
          font-size: 12px;
          font-weight: 600;
          color: #5C4B3B;
        }

        /* Scenic Mountain + Green Meadow + Infinite Cat Train Section */
        .mv-scenic-wrap {
          width: 100%;
          background: linear-gradient(180deg, #FFF8E8 0%, #FDE5B4 58%, #FAD48B 100%);
          position: relative;
          z-index: 3;
          overflow: hidden;
        }
        .mv-top-wave {
          display: block;
          width: 100%;
          height: 54px;
          margin-bottom: -1px;
        }
        .mv-scenic-header {
          max-width: 640px;
          margin: 12px auto 12px;
          padding: 0 24px;
          text-align: center;
          position: relative;
          z-index: 4;
        }
        .mv-scenic-header h2 {
          margin: 0 0 8px;
          font-size: clamp(23px, 3vw, 33px);
          color: #1E1C1A;
        }
        .mv-scenic-header p {
          margin: 0;
          font-size: 15px;
          line-height: 1.6;
          color: #5C4B3B;
        }

        .mv-landscape-stage {
          position: relative;
          width: 100%;
          height: 360px;
          margin-top: 8px;
        }
        .mv-mountains-svg {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 104px;
          width: 100%;
          height: 220px;
          pointer-events: none;
          z-index: 1;
        }
        .mv-meadow-ground {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 112px;
          background: linear-gradient(180deg, #86B358 0%, #689641 62%, #557E33 100%);
          border-top: 3px solid #9EC672;
          z-index: 2;
        }
        .mv-meadow-flowers {
          position: absolute;
          inset: 0;
          background-image:
            radial-gradient(circle at 12% 35%, #FFF8D6 2.5px, transparent 3px),
            radial-gradient(circle at 28% 72%, #FFFFFF 2px, transparent 2.5px),
            radial-gradient(circle at 46% 30%, #FFE58F 2.5px, transparent 3px),
            radial-gradient(circle at 64% 75%, #FFF8D6 2.5px, transparent 3px),
            radial-gradient(circle at 82% 38%, #FFFFFF 2px, transparent 2.5px),
            radial-gradient(circle at 93% 68%, #FFE58F 2.5px, transparent 3px);
          background-size: 420px 112px;
          opacity: 0.8;
        }

        /* Railway Track */
        .mv-railway-bed {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 56px;
          height: 12px;
          z-index: 3;
          background: repeating-linear-gradient(
            90deg,
            #6E4726 0px,
            #6E4726 11px,
            transparent 11px,
            transparent 26px
          );
        }
        .mv-railway-bed::before {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          top: 0;
          height: 4px;
          background: linear-gradient(180deg, #EAE4D7 0%, #8C8275 100%);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.25);
        }

        /* 3-Copy Seamless Loop (-33.333333%) */
        @keyframes mvTrainRoll {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-33.333333%, 0, 0);
          }
        }
        @keyframes mvWheelSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
        @keyframes mvSmokePuff {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(0.95);
            opacity: 0.85;
          }
          50% {
            transform: translate3d(9px, -8px, 0) scale(1.12);
            opacity: 0.45;
          }
        }
        .mv-smoke {
          animation: mvSmokePuff 2.4s ease-in-out infinite;
        }
        .mv-smoke-2 {
          animation-delay: 0.6s;
        }
        .mv-smoke-3 {
          animation-delay: 1.2s;
        }
        .mv-wheel {
          animation: mvWheelSpin 2.4s linear infinite;
          will-change: transform;
        }
        .mv-train-viewport {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 68px;
          z-index: 4;
          overflow: visible;
          contain: layout style;
        }
        .mv-train-track {
          display: flex;
          width: max-content;
          animation: mvTrainRoll 34s linear infinite;
          will-change: transform;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          transform: translate3d(0, 0, 0);
        }
        .mv-train-consist {
          display: flex;
          align-items: flex-end;
          padding-right: 76px;
          flex-shrink: 0;
        }
        .mv-train-engine {
          flex-shrink: 0;
        }
        .mv-train-car-wrap {
          display: flex;
          align-items: flex-end;
          flex-shrink: 0;
        }
        .mv-coupling {
          width: 20px;
          height: 7px;
          background: #5C4024;
          border-radius: 3.5px;
          margin-bottom: 34px;
          position: relative;
        }
        .mv-coupling::after {
          content: '';
          position: absolute;
          left: 50%;
          top: -3px;
          transform: translateX(-50%);
          width: 7px;
          height: 13px;
          border-radius: 3.5px;
          background: #E69D24;
        }

        /* Vintage Passenger Coach */
        .mv-train-car {
          margin: 0;
          width: 196px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .mv-car-roof {
          width: 206px;
          height: 14px;
          background: linear-gradient(180deg, #362F2A 0%, #221D19 100%);
          border-radius: 14px 14px 3px 3px;
          border-bottom: 3px solid #E69D24;
        }
        .mv-car-body {
          width: 192px;
          background: linear-gradient(180deg, #FFFDF8 0%, #FFF2D6 100%);
          border-left: 3px solid #D98A2B;
          border-right: 3px solid #D98A2B;
          border-bottom: 4px solid #B56919;
          border-radius: 0 0 12px 12px;
          padding: 9px 10px 8px;
          box-shadow: 0 6px 14px rgba(45, 32, 14, 0.12);
        }
        .mv-car-window {
          width: 100%;
          height: 118px;
          border-radius: 10px;
          overflow: hidden;
          border: 2.5px solid #E6A945;
          background: #FFF6E5;
          transform: translateZ(0);
        }
        .mv-car-window img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .mv-car-fallback {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .mv-car-nameplate {
          margin-top: 7px;
          text-align: center;
        }
        .mv-car-nameplate span {
          display: inline-block;
          background: #F6C258;
          color: #1E1C1A;
          font-size: 13.5px;
          font-weight: 800;
          padding: 2px 14px;
          border-radius: 999px;
          border: 1.5px solid #C98218;
        }
        .mv-car-chassis {
          width: 174px;
          height: 10px;
          background: #2A241E;
          border-radius: 5px;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 0 20px;
          margin-bottom: 16px;
        }
        .mv-car-wheel {
          width: 28px;
          height: 28px;
          border-radius: 999px;
          background: radial-gradient(circle, #3D352E 0%, #3D352E 38%, #2A241E 40%);
          border: 3px solid #E69D24;
          margin-top: -2px;
          position: relative;
        }
        .mv-car-wheel::after {
          content: '';
          position: absolute;
          inset: 50% 2px auto 2px;
          height: 2px;
          background: #E69D24;
          transform: translateY(-50%);
        }

        /* Caboose at the End of the Train */
        .mv-caboose {
          width: 122px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .mv-caboose-cupola {
          width: 58px;
          height: 16px;
          background: #C45828;
          border: 2.5px solid #7A3112;
          border-bottom: none;
          border-radius: 8px 8px 0 0;
        }
        .mv-caboose-roof {
          width: 130px;
          height: 12px;
          background: #2A241E;
          border-radius: 10px 10px 3px 3px;
          border-bottom: 3px solid #E69D24;
        }
        .mv-caboose-body {
          width: 118px;
          height: 106px;
          background: linear-gradient(180deg, #D97B34 0%, #C45828 100%);
          border-left: 3px solid #7A3112;
          border-right: 3px solid #7A3112;
          border-bottom: 4px solid #7A3112;
          border-radius: 0 0 12px 12px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .mv-caboose-window {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: #FFF8E7;
          border: 2.5px solid #E69D24;
          color: #C4821A;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .mv-caboose-chassis {
          width: 106px;
          padding: 0 12px;
        }

        /* Bottom Warm CTA Section */
        .mv-bottom-cta-wrap {
          background: #557E33;
          padding: 10px 24px 62px;
          position: relative;
          z-index: 3;
        }
        .mv-bottom-cta {
          max-width: 980px;
          margin: 0 auto;
          background: linear-gradient(135deg, #FFFDF8 0%, #FFF3D6 100%);
          border: 2px solid rgba(246, 194, 88, 0.85);
          border-radius: 22px;
          padding: 28px 34px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          box-shadow: 0 14px 30px rgba(24, 42, 12, 0.22);
        }
        .mv-bottom-cta h3 {
          margin: 0 0 6px;
          font-size: 22px;
          color: #1E1C1A;
        }
        .mv-bottom-cta p {
          margin: 0;
          font-size: 14.5px;
          color: #4D4136;
        }
        .mv-bottom-cta-actions {
          display: flex;
          gap: 12px;
          flex-shrink: 0;
        }

        /* Borderless Footer with Upward Shadow */
        .landing-footer {
          position: relative;
          z-index: 4;
          border: none !important;
          border-top: none !important;
          outline: none !important;
          box-shadow: 0 -8px 24px rgba(24, 38, 12, 0.28) !important;
        }

        /* Tablet Adjustments (<= 920px) */
        @media (max-width: 920px) {
          .landing-hero {
            min-height: auto;
            padding: 32px 24px 36px !important;
          }
          .landing-hero .hero-features {
            gap: 14px !important;
          }
          .mv-flip-scene {
            height: 226px;
          }
          .mv-card-cat-svg {
            width: 112px;
            height: 124px;
          }
          .balloon-rise svg {
            width: 82px !important;
            height: auto !important;
          }
          .mv-bottom-cta {
            flex-direction: column;
            text-align: center;
            padding: 26px 22px;
          }
        }

        /* Mobile Adjustments (<= 640px) */
        @media (max-width: 640px) {
          .landing-nav {
            padding: 12px 16px !important;
          }
          .landing-nav-actions {
            gap: 7px !important;
          }
          .mv-nav-pill {
            padding: 7px 13px;
            font-size: 12.5px;
          }
          .cat-scene {
            top: 62px !important;
          }
          .balloon-rise.b2,
          .balloon-rise.b3,
          .balloon-rise.b5,
          .balloon-rise.b6 {
            display: none !important;
          }
          .balloon-rise.b1 {
            left: -14px !important;
            right: auto !important;
            opacity: 0.42 !important;
          }
          .balloon-rise.b4 {
            right: -14px !important;
            left: auto !important;
            opacity: 0.42 !important;
          }
          .balloon-rise svg {
            width: 56px !important;
            height: auto !important;
          }
          .svg-cloud,
          .mv-extra-cloud {
            opacity: 0.45 !important;
          }
          .landing-hero {
            padding: 18px 16px 24px !important;
          }
          .landing-hero .hero-pill {
            font-size: 11.5px !important;
            padding: 6px 14px !important;
            margin-bottom: 12px !important;
          }
          .landing-hero h1 {
            font-size: clamp(26px, 7.2vw, 33px) !important;
            margin-bottom: 10px !important;
          }
          .landing-hero .hero-sub {
            font-size: 14px !important;
            line-height: 1.55 !important;
            margin-bottom: 16px !important;
          }
          .landing-hero .hero-cta {
            flex-direction: column;
            width: 100%;
            max-width: 320px;
            gap: 10px !important;
            margin-bottom: 20px !important;
          }
          .landing-hero .hero-btn {
            width: 100%;
            display: inline-flex;
            justify-content: center;
            align-items: center;
            padding: 11px 20px !important;
            font-size: 14px !important;
          }

          /* Single-Card Mobile Carousel */
          .mv-features-carousel {
            width: 100%;
            max-width: 360px;
            margin: 0 auto;
            padding: 0 18px;
            box-sizing: border-box;
            position: relative;
          }
          .landing-hero .hero-features {
            display: flex !important;
            flex-direction: row !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 6px 0 18px !important;
            gap: 16px !important;
            overflow-x: auto !important;
            scroll-snap-type: x mandatory;
            scroll-padding-inline: 0;
            scroll-behavior: smooth;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            box-sizing: border-box;
          }
          .landing-hero .hero-features::-webkit-scrollbar {
            display: none;
          }
          .mv-flip-scene {
            flex: 0 0 100%;
            width: 100%;
            max-width: 100%;
            height: 226px;
            scroll-snap-align: start;
            scroll-snap-stop: always;
          }
          .mv-flip-face {
            box-shadow: 0 8px 16px -4px rgba(61, 44, 24, 0.14), 0 2px 6px rgba(61, 44, 24, 0.06) !important;
          }
          .mv-card-cat-svg {
            width: 120px;
            height: 132px;
          }
          .mv-card-front-label {
            font-size: 15.5px;
          }
          .mv-carousel-arrow {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            position: absolute;
            top: calc(50% - 6px);
            transform: translateY(-50%);
            z-index: 6;
            width: 34px;
            height: 34px;
            border-radius: 999px;
            border: 1.5px solid rgba(217, 138, 30, 0.35);
            background: #FFFDF8;
            color: #2A241E;
            box-shadow: 0 4px 12px rgba(42, 36, 30, 0.16);
            cursor: pointer;
            padding: 0;
            user-select: none;
            -webkit-user-select: none;
            -webkit-touch-callout: none;
            touch-action: manipulation;
            -webkit-tap-highlight-color: transparent;
            transition: transform 0.16s ease, opacity 0.16s ease, background-color 0.16s ease;
          }
          .mv-carousel-arrow.prev {
            left: 2px;
          }
          .mv-carousel-arrow.next {
            right: 2px;
          }
          .mv-carousel-arrow:active:not([aria-disabled="true"]) {
            transform: translateY(-50%) scale(0.93);
            background: #FFF3D6;
          }
          .mv-carousel-arrow[aria-disabled="true"] {
            opacity: 0.42;
            cursor: default;
            pointer-events: none;
          }
          .mv-carousel-dots {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin-top: 2px;
            user-select: none;
            -webkit-user-select: none;
          }
          .mv-carousel-dot {
            width: 8px;
            height: 8px;
            border-radius: 999px;
            border: none;
            padding: 0;
            background: rgba(42, 36, 30, 0.24);
            cursor: pointer;
            touch-action: manipulation;
            -webkit-tap-highlight-color: transparent;
            transition: width 0.25s ease, background-color 0.25s ease;
          }
          .mv-carousel-dot.is-active {
            width: 24px;
            background: #2A241E;
          }
          .mv-hero-bottom-wave {
            height: 24px;
          }

          /* About Section Mobile */
          .landing-about-wrap {
            padding: 32px 18px 40px;
          }
          .landing-about-inner {
            grid-template-columns: 1fr;
            gap: 16px;
            text-align: center;
          }
          .landing-about-copy {
            text-align: center;
          }
          .landing-about-copy p {
            font-size: 14.5px;
          }
          .mv-cursor-cat-svg {
            width: 185px;
            height: 170px;
          }
          .mv-impact-row {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 8px;
          }
          .mv-impact-pill {
            padding: 10px 6px;
            border-radius: 12px;
          }
          .mv-impact-pill strong {
            font-size: 16px;
          }
          .mv-impact-pill span {
            display: block;
            margin-top: 2px;
            font-size: 10.5px;
            line-height: 1.25;
          }

          /* Scenic Train Mobile Proportions */
          .mv-top-wave {
            height: 34px;
          }
          .mv-scenic-header {
            padding: 0 18px;
            margin: 6px auto 6px;
          }
          .mv-scenic-header p {
            font-size: 14px;
          }
          .mv-landscape-stage {
            height: 295px;
          }
          .mv-mountains-svg {
            bottom: 84px;
            height: 165px;
          }
          .mv-meadow-ground {
            height: 90px;
          }
          .mv-railway-bed {
            bottom: 44px;
          }
          .mv-train-viewport {
            bottom: 56px;
          }
          .mv-train-consist {
            padding-right: 52px;
          }
          .mv-train-engine svg {
            width: 204px;
            height: 168px;
          }
          .mv-train-car {
            width: 164px;
          }
          .mv-car-roof {
            width: 172px;
            height: 12px;
          }
          .mv-car-body {
            width: 160px;
            padding: 7px 8px 7px;
          }
          .mv-car-window {
            height: 96px;
          }
          .mv-car-nameplate span {
            font-size: 12.5px;
            padding: 2px 12px;
          }
          .mv-car-chassis {
            width: 146px;
            padding: 0 16px;
          }
          .mv-caboose {
            width: 106px;
          }
          .mv-caboose-roof {
            width: 114px;
          }
          .mv-caboose-body {
            width: 102px;
            height: 88px;
          }
          .mv-caboose-chassis {
            width: 92px;
            padding: 0 10px;
          }

          /* Bottom CTA & Footer Mobile */
          .mv-bottom-cta-wrap {
            padding: 8px 16px 44px;
          }
          .mv-bottom-cta {
            padding: 22px 18px;
            border-radius: 18px;
            gap: 16px;
          }
          .mv-bottom-cta h3 {
            font-size: 19px;
          }
          .mv-bottom-cta p {
            font-size: 13.5px;
          }
          .mv-bottom-cta-actions {
            flex-direction: column;
            width: 100%;
          }
          .mv-bottom-cta-actions .btn {
            width: 100%;
            display: inline-flex;
            justify-content: center;
          }
          .landing-footer p {
            font-size: 12.5px;
            padding: 0 14px;
          }
        }

        /* Extra-Small Phones (<= 380px) */
        @media (max-width: 380px) {
          .landing-brand-text .brand-sub {
            display: none;
          }
          .mv-impact-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Hero + Sky Zone */}
      <div className="mv-hero-sky-zone">
        {/* Golden-Amber Header */}
        <header className="landing-nav">
          <Link to="/" className="landing-brand">
            <img src="/logo.png" alt="Meowvement Logo" />
            <div className="landing-brand-text">
              <span className="brand-title">Meowvement</span>
              <span className="brand-sub">Rescue &amp; Adoption</span>
            </div>
          </Link>

          <div className="landing-nav-actions">
            <Link to="/about" className="mv-nav-pill mv-nav-pill-light">
              About
            </Link>
            {user && (
              <button type="button" className="mv-nav-pill mv-nav-pill-dark" onClick={logout}>
                Log out
              </button>
            )}
          </div>
        </header>

        {/* Sky Scene: 10 Drifting Clouds & 6 Rising Hot Air Balloons */}
        <div className="cat-scene" aria-hidden="true">
          <div className="svg-cloud sc1"><SoftCloud width={210} opacity={0.65} /></div>
          <div className="svg-cloud sc2"><SoftCloud width={165} opacity={0.50} /></div>
          <div className="svg-cloud sc3"><SoftCloud width={235} opacity={0.44} /></div>
          <div className="svg-cloud sc4"><SoftCloud width={150} opacity={0.55} /></div>
          <div className="mv-extra-cloud mv-cloud-5"><SoftCloud width={145} opacity={0.42} /></div>
          <div className="mv-extra-cloud mv-cloud-6"><SoftCloud width={195} opacity={0.58} /></div>
          <div className="mv-extra-cloud mv-cloud-7"><SoftCloud width={175} opacity={0.50} /></div>
          <div className="mv-extra-cloud mv-cloud-8"><SoftCloud width={140} opacity={0.40} /></div>
          <div className="mv-extra-cloud mv-cloud-9"><SoftCloud width={205} opacity={0.46} /></div>
          <div className="mv-extra-cloud mv-cloud-10"><SoftCloud width={160} opacity={0.45} /></div>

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

        {/* Full-Viewport Hero */}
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

          {/* 3 Interactive Chibi Sitting Cat Flip Cards */}
          <div className="mv-features-carousel">
            <button
              type="button"
              tabIndex={-1}
              className="mv-carousel-arrow prev"
              onPointerDown={clearSelectionAndFocus}
              onClick={(e) => scrollToCard(activeSlide - 1, e)}
              aria-disabled={activeSlide === 0}
              aria-label="Previous feature card"
            >
              <ChevronIcon direction="left" size={18} />
            </button>

            <div
              ref={featuresRef}
              className="hero-features"
              onScroll={handleFeaturesScroll}
            >
              {FLIP_CARDS.map((card) => {
                const isFlipped = !!flipped[card.num];
                return (
                  <div
                    key={card.num}
                    className={`mv-flip-scene ${isFlipped ? 'is-flipped' : ''}`}
                    onClick={() => toggleCard(card.num)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleCard(card.num);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isFlipped}
                    aria-label={`${card.title} card — ${isFlipped ? 'show cat' : 'read details'}`}
                  >
                    <div className="mv-flip-inner">
                      <div className="mv-flip-face mv-flip-front">
                        <div className="mv-flip-front-top">
                          <div className="feature-badge">
                            <span>{card.num}</span>
                            <PawIcon />
                          </div>
                          <span className="mv-flip-icon-pill" aria-hidden="true">
                            <FlipSymbol size={14} />
                          </span>
                        </div>

                        <SittingCardCat variant={card.variant} />
                        <p className="mv-card-front-label">{card.title}</p>
                      </div>

                      <div className="mv-flip-face mv-flip-back">
                        <div>
                          <div className="mv-flip-front-top">
                            <div className="feature-badge">
                              <span>{card.num}</span>
                              <PawIcon />
                            </div>
                            <span className="mv-flip-icon-pill" aria-hidden="true">
                              <FlipSymbol size={14} />
                            </span>
                          </div>
                          <h3>{card.title}</h3>
                          <p>{card.description}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              tabIndex={-1}
              className="mv-carousel-arrow next"
              onPointerDown={clearSelectionAndFocus}
              onClick={(e) => scrollToCard(activeSlide + 1, e)}
              aria-disabled={activeSlide === FLIP_CARDS.length - 1}
              aria-label="Next feature card"
            >
              <ChevronIcon direction="right" size={18} />
            </button>
          </div>

          {/* Mobile Carousel Dots */}
          <div className="mv-carousel-dots" role="tablist" aria-label="Feature cards">
            {FLIP_CARDS.map((card, index) => (
              <button
                key={card.num}
                type="button"
                tabIndex={-1}
                className={`mv-carousel-dot ${activeSlide === index ? 'is-active' : ''}`}
                onPointerDown={clearSelectionAndFocus}
                onClick={(e) => scrollToCard(index, e)}
                aria-label={`View ${card.title}`}
                aria-selected={activeSlide === index}
              />
            ))}
          </div>
        </main>

        {/* Soft Wave Transition into About Section */}
        <svg
          className="mv-hero-bottom-wave"
          viewBox="0 0 1440 44"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 16 Q360 44 720 22 T1440 18 V44 H0 Z" fill="#FFFDF8" />
        </svg>
      </div>

      {/* Section 1: About Meowvement + Cursor Cat */}
      <section
        id="about-meowvement"
        className="landing-about-wrap"
        aria-labelledby="landing-about-title"
      >
        <div
          ref={aboutRef}
          className={`landing-about-inner mv-reveal ${aboutVisible ? 'is-visible' : ''}`}
        >
          <CursorCatFace />

          <div className="landing-about-copy">
            <span className="landing-about-eyebrow">About Meowvement</span>
            <h2 id="landing-about-title">A Community-Powered Stray Rescue &amp; Adoption Platform</h2>
            <p>
              <strong>Meowvement</strong> bridges compassionate citizens and local shelter teams to make
              stray cat rescue faster, more transparent, and easier to support.
            </p>
            <p>
              Whether you spot an injured or abandoned cat on your street, want to follow a rescue's
              recovery journey, or are ready to welcome a vaccinated cat into your home, everything
              happens in one simple portal.
            </p>

            <div className="mv-impact-row">
              <div className="mv-impact-pill">
                <strong>24/7</strong>
                <span>Community Stray Alerts</span>
              </div>
              <div className="mv-impact-pill">
                <strong>100%</strong>
                <span>Vet-Checked Rescues</span>
              </div>
              <div className="mv-impact-pill">
                <strong>Live</strong>
                <span>Adoption Status Tracking</span>
              </div>
            </div>

            <div style={{ marginTop: 20 }}>
              <Link to="/about" className="btn white-btn">
                Learn More About Us
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Seamless Hillside Wave + Mountains + Green Field + Rescue Cat Train */}
      <section className="mv-scenic-wrap" aria-labelledby="mv-gallery-title">
        <svg
          className="mv-top-wave"
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 0 H1440 V22 Q1080 62 720 32 T0 36 Z" fill="#FFFDF8" />
        </svg>

        <div
          ref={galleryHeaderRef}
          className={`mv-scenic-header mv-reveal ${galleryHeaderVisible ? 'is-visible' : ''}`}
        >
          <span className="landing-about-eyebrow">Furry Faces Waiting for Love</span>
          <h2 id="mv-gallery-title">Meet Some of Our Rescues</h2>
          <p>
            All aboard the Meowvement express—every rescued cat is nurtured back to health and
            ready for a loving forever home.
          </p>
        </div>

        <div className="mv-landscape-stage">
          <svg
            className="mv-mountains-svg"
            viewBox="0 0 1440 220"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 220 L0 135 L180 42 L370 130 L560 28 L760 125 L960 36 L1160 132 L1320 55 L1440 115 L1440 220 Z"
              fill="#E3BA82"
              opacity="0.55"
            />
            <path
              d="M0 220 L0 162 Q240 86 480 154 T960 142 T1440 148 L1440 220 Z"
              fill="#A8C078"
              opacity="0.88"
            />
          </svg>

          <div className="mv-meadow-ground" aria-hidden="true">
            <div className="mv-meadow-flowers" />
          </div>
          <div className="mv-railway-bed" aria-hidden="true" />

          <div className="mv-train-viewport">
            <div className="mv-train-track">
              {[0, 1, 2].map((loopIndex) => (
                <div
                  key={loopIndex}
                  className="mv-train-consist"
                  aria-hidden={loopIndex > 0 ? 'true' : undefined}
                >
                  <TrainLocomotive />
                  {RESCUE_CAT_PHOTOS.map((cat) => (
                    <TrainCarriage key={`${loopIndex}-${cat.name}`} cat={cat} />
                  ))}
                  <TrainCaboose />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Warm Action Banner */}
      <section className="mv-bottom-cta-wrap">
        <div
          ref={ctaRef}
          className={`mv-bottom-cta mv-reveal ${ctaVisible ? 'is-visible' : ''}`}
        >
          <div>
            <h3>Spotted a Stray Cat or Ready to Adopt?</h3>
            <p>Create a free Meowvement account to report sightings or browse available cats today.</p>
          </div>
          <div className="mv-bottom-cta-actions">
            {user ? (
              <Link to="/dashboard" className="btn white-btn">Go to Dashboard</Link>
            ) : (
              <>
                <Link to="/register" className="btn white-btn">Get Started</Link>
                <Link to="/login" className="btn">Log in</Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Borderless Single-Line Footer with Upward Shadow */}
      <footer className="landing-footer">
        <p>
          &copy; 2026 <strong>Meowvement</strong> &bull; Developed by Joveylaine P. De Guzman
        </p>
      </footer>
    </div>
  );
}