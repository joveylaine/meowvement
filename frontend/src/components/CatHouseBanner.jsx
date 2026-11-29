function Flower({ x, y, petal = '#F0B65A', center = '#1E1C1A', scale = 1 }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Stem & leaves */}
      <path d="M0 0 Q-1 9 0 18" stroke="#6E8B57" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <ellipse cx="-3.5" cy="11" rx="3.5" ry="1.8" transform="rotate(-25 -3.5 11)" fill="#7FA065" />
      <ellipse cx="3.5" cy="9" rx="3.5" ry="1.8" transform="rotate(25 3.5 9)" fill="#7FA065" />
      {/* 5 Petals */}
      <circle cx="0" cy="-4.5" r="3" fill={petal} />
      <circle cx="4.3" cy="-1.4" r="3" fill={petal} />
      <circle cx="2.7" cy="3.6" r="3" fill={petal} />
      <circle cx="-2.7" cy="3.6" r="3" fill={petal} />
      <circle cx="-4.3" cy="-1.4" r="3" fill={petal} />
      {/* Center */}
      <circle cx="0" cy="0" r="2.2" fill={center} />
    </g>
  );
}

export default function CatHouseBanner() {
  return (
    <div className="cat-yard-banner" aria-hidden="true">
      <svg
        className="cat-yard-svg"
        viewBox="0 0 1440 135"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="yardSkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDF8EE" />
            <stop offset="100%" stopColor="#F2E4CC" />
          </linearGradient>
        </defs>

        {/* Full-bleed Sky */}
        <rect x="0" y="0" width="1440" height="135" fill="url(#yardSkyGrad)" />

        {/* Continuously Moving Background Clouds */}
        <g className="yard-cloud-track">
          <g transform="translate(110, 18)" opacity="0.8">
            <path d="M22 28 H84 C94 28 100 22 100 15 C100 8 94 3 86 3 C82 -2 75 -4 68 -3 C62 -7 53 -6 48 0 C43 -3 36 -2 32 3 C25 2 18 7 17 14 C10 14 4 19 4 24 C4 27 11 28 22 28 Z" fill="#FFFFFF" />
          </g>
          <g transform="translate(460, 12)" opacity="0.65">
            <path d="M18 24 H70 C79 24 84 19 84 13 C84 7 79 3 72 3 C69 -1 63 -3 57 -2 C52 -5 44 -4 40 1 C36 -2 30 -1 27 3 C21 2 15 6 14 12 C8 12 3 16 3 20 C3 23 9 24 18 24 Z" fill="#FFFFFF" />
          </g>
          <g transform="translate(910, 18)" opacity="0.78">
            <path d="M22 28 H84 C94 28 100 22 100 15 C100 8 94 3 86 3 C82 -2 75 -4 68 -3 C62 -7 53 -6 48 0 C43 -3 36 -2 32 3 C25 2 18 7 17 14 C10 14 4 19 4 24 C4 27 11 28 22 28 Z" fill="#FFFFFF" />
          </g>
          <g transform="translate(1240, 14)" opacity="0.62">
            <path d="M18 24 H70 C79 24 84 19 84 13 C84 7 79 3 72 3 C69 -1 63 -3 57 -2 C52 -5 44 -4 40 1 C36 -2 30 -1 27 3 C21 2 15 6 14 12 C8 12 3 16 3 20 C3 23 9 24 18 24 Z" fill="#FFFFFF" />
          </g>
        </g>

        {/* Full-Width Rolling Hills */}
        <path
          d="M0 112 Q320 84 680 108 T1440 102 L1440 135 L0 135 Z"
          fill="#E8DAC3"
        />
        <path
          d="M0 118 Q420 100 840 116 T1440 110 L1440 135 L0 135 Z"
          fill="#DFCEB2"
        />

        {/* Trees Framing Left & Right of Centered House */}
        {/* Left Tree */}
        <g transform="translate(495, 52)">
          <rect x="21" y="34" width="7" height="30" rx="2" fill="#7A5230" />
          <circle cx="24.5" cy="24" r="19" fill="#9EB384" stroke="#1E1C1A" strokeWidth="1.5" />
          <circle cx="13" cy="30" r="13" fill="#B2C697" stroke="#1E1C1A" strokeWidth="1.5" />
          <circle cx="36" cy="30" r="13" fill="#8DA373" stroke="#1E1C1A" strokeWidth="1.5" />
        </g>

        {/* Left Shrub */}
        <g transform="translate(555, 72)">
          <rect x="13" y="24" width="5" height="20" rx="1.5" fill="#7A5230" />
          <circle cx="15.5" cy="17" r="14" fill="#B5C99A" stroke="#1E1C1A" strokeWidth="1.5" />
        </g>

        {/* Right Tree */}
        <g transform="translate(895, 50)">
          <rect x="22" y="36" width="7" height="30" rx="2" fill="#7A5230" />
          <circle cx="25.5" cy="24" r="20" fill="#9EB384" stroke="#1E1C1A" strokeWidth="1.5" />
          <circle cx="13" cy="31" r="13" fill="#8DA373" stroke="#1E1C1A" strokeWidth="1.5" />
          <circle cx="38" cy="31" r="13" fill="#B2C697" stroke="#1E1C1A" strokeWidth="1.5" />
        </g>

        {/* Right Shrub */}
        <g transform="translate(845, 72)">
          <rect x="13" y="24" width="5" height="20" rx="1.5" fill="#7A5230" />
          <circle cx="15.5" cy="17" r="14" fill="#B5C99A" stroke="#1E1C1A" strokeWidth="1.5" />
        </g>

        {/* Chimney Smoke Puffs (centered above house) */}
        <circle className="smoke-puff s1" cx="748" cy="30" r="4" fill="#D5C8B4" />
        <circle className="smoke-puff s2" cx="753" cy="22" r="5" fill="#DFD4C3" />

        {/* Centered Cozy Cat-Ear Shelter House */}
        <g className="shelter-house" transform="translate(663, 30)">
          <rect x="74" y="6" width="12" height="24" rx="2" fill="#8C5832" stroke="#1E1C1A" strokeWidth="1.5" />
          <rect x="16" y="38" width="82" height="48" rx="4" fill="#FFFDF9" stroke="#1E1C1A" strokeWidth="1.8" />
          <polygon points="8,40 57,12 106,40" fill="#1E1C1A" />
          {/* Cat Ears */}
          <polygon points="30,27 35,12 45,20" fill="#1E1C1A" />
          <polygon points="84,27 79,12 69,20" fill="#1E1C1A" />
          <polygon points="33,25 36,16 42,21" fill="#F0B65A" />
          <polygon points="81,25 78,16 72,21" fill="#F0B65A" />
          {/* Door */}
          <path d="M48 86 V62 A9 9 0 0 1 66 62 V86 Z" fill="#D99426" stroke="#1E1C1A" strokeWidth="1.6" />
          <circle cx="62" cy="74" r="1.6" fill="#1E1C1A" />
          {/* Windows */}
          <rect x="25" y="52" width="15" height="15" rx="2.5" fill="#F5C469" stroke="#1E1C1A" strokeWidth="1.5" />
          <line x1="32.5" y1="52" x2="32.5" y2="67" stroke="#1E1C1A" strokeWidth="1.2" />
          <line x1="25" y1="59.5" x2="40" y2="59.5" stroke="#1E1C1A" strokeWidth="1.2" />

          <rect x="74" y="52" width="15" height="15" rx="2.5" fill="#F5C469" stroke="#1E1C1A" strokeWidth="1.5" />
          <line x1="81.5" y1="52" x2="81.5" y2="67" stroke="#1E1C1A" strokeWidth="1.2" />
          <line x1="74" y1="59.5" x2="89" y2="59.5" stroke="#1E1C1A" strokeWidth="1.2" />
        </g>

        {/* Ground Path */}
        <line x1="0" y1="118" x2="1440" y2="118" stroke="#CBB799" strokeWidth="1.5" />

        {/* Garden Flowers Across the Yard */}
        <Flower x={175} y={102} petal="#F29E7A" center="#FFF6E5" scale={0.95} />
        <Flower x={200} y={105} petal="#F0B65A" center="#1E1C1A" scale={0.8} />
        <Flower x={445} y={103} petal="#FFFDF9" center="#F0B65A" scale={0.9} />
        <Flower x={625} y={103} petal="#F0B65A" center="#1E1C1A" scale={0.95} />
        <Flower x={645} y={106} petal="#F29E7A" center="#FFF6E5" scale={0.8} />
        <Flower x={795} y={104} petal="#F29E7A" center="#FFF6E5" scale={0.85} />
        <Flower x={816} y={102} petal="#FFFDF9" center="#F0B65A" scale={0.95} />
        <Flower x={1025} y={104} petal="#F0B65A" center="#1E1C1A" scale={0.9} />
        <Flower x={1255} y={102} petal="#F29E7A" center="#FFF6E5" scale={0.95} />
        <Flower x={1280} y={105} petal="#FFFDF9" center="#F0B65A" scale={0.8} />

        {/* Cute, Well-Proportioned Walking Cat */}
        <g className="walking-cat">
          <g transform="translate(0, 82)">
            {/* Graceful S-Curve Tail */}
            <path
              className="cat-tail-sway"
              d="M11 22 C3 19, 1 10, 7 7 C10 5, 11 9, 8 11"
              fill="none"
              stroke="#1E1C1A"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Back Legs */}
            <rect className="walk-leg-2" x="14" y="24" width="3.6" height="11" rx="1.8" fill="#1E1C1A" />
            <rect className="walk-leg-1" x="19" y="24" width="3.6" height="11" rx="1.8" fill="#2F2B27" />
            {/* Front Legs */}
            <rect className="walk-leg-2" x="29" y="24" width="3.6" height="11" rx="1.8" fill="#2F2B27" />
            <rect className="walk-leg-1" x="34" y="24" width="3.6" height="11" rx="1.8" fill="#1E1C1A" />
            {/* Smooth Torso & Chest */}
            <path
              d="M11 22 C11 16, 18 15, 26 15 C34 15, 40 17, 40 22 C40 26, 34 27, 25 27 C16 27, 11 26, 11 22 Z"
              fill="#1E1C1A"
            />
            {/* Golden Collar */}
            <path d="M31 15.5 Q35 19 38.5 16" fill="none" stroke="#F0B65A" strokeWidth="2.2" strokeLinecap="round" />
            {/* Cute Round Cat Head with Cheeks */}
            <ellipse cx="38" cy="12" rx="8.5" ry="7.2" fill="#1E1C1A" />
            {/* Outer Ears */}
            <polygon points="31,7 32,0 37,5.5" fill="#1E1C1A" />
            <polygon points="39,5.5 44,0 45,7" fill="#1E1C1A" />
            {/* Inner Pink/Amber Ears */}
            <polygon points="32.5,6 33,2 35.8,5.2" fill="#F2A7A0" />
            <polygon points="40.2,5.2 43,2 43.5,6" fill="#F2A7A0" />
            {/* Expressive Golden Eyes */}
            <ellipse cx="36" cy="11.5" rx="1.4" ry="1.7" fill="#F0B65A" />
            <ellipse cx="41.2" cy="11.5" rx="1.4" ry="1.7" fill="#F0B65A" />
            <circle cx="36.3" cy="11" r="0.5" fill="#1E1C1A" />
            <circle cx="41.5" cy="11" r="0.5" fill="#1E1C1A" />
            {/* Cute Little Pink Nose & Mouth */}
            <polygon points="38.2,13.5 39.8,13.5 39,14.6" fill="#F2A7A0" />
            <path d="M37.5 15.3 Q39 16.4 40.5 15.3" fill="none" stroke="#CFC6B8" strokeWidth="0.9" strokeLinecap="round" />
            {/* Tiny Whiskers */}
            <line x1="29" y1="12.5" x2="33" y2="13" stroke="#7A7062" strokeWidth="0.8" />
            <line x1="29" y1="14.5" x2="33" y2="14.3" stroke="#7A7062" strokeWidth="0.8" />
            <line x1="44" y1="13" x2="48" y2="12.5" stroke="#7A7062" strokeWidth="0.8" />
            <line x1="44" y1="14.3" x2="48" y2="14.5" stroke="#7A7062" strokeWidth="0.8" />
          </g>
        </g>

        {/* Gently Flying Butterfly */}
        <g className="flying-butterfly">
          <g transform="translate(0, 52)">
            <ellipse className="wing-left" cx="8" cy="8" rx="6" ry="4.5" fill="#F0B65A" stroke="#1E1C1A" strokeWidth="1.2" />
            <ellipse className="wing-right" cx="15" cy="7" rx="5.5" ry="4" fill="#F9D68B" stroke="#1E1C1A" strokeWidth="1.2" />
            <line x1="11.5" y1="4" x2="11.5" y2="13" stroke="#1E1C1A" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        </g>

        {/* Subtle Grass Tufts */}
        <g stroke="#B39F82" strokeWidth="1.5" strokeLinecap="round" fill="none">
          <path d="M310 118 L307 111 M310 118 L311 110 M310 118 L315 112" />
          <path d="M595 118 L592 111 M595 118 L596 110 M595 118 L600 112" />
          <path d="M845 118 L842 111 M845 118 L846 110 M845 118 L850 112" />
          <path d="M1135 118 L1132 111 M1135 118 L1136 110 M1135 118 L1140 112" />
        </g>
      </svg>
    </div>
  );
}