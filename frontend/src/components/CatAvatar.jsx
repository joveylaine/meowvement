export const CAT_AVATARS = [
  { id: 'initials', label: 'Initials' },
  { id: 'tuxedo', label: 'Tuxedo' },
  { id: 'ginger', label: 'Ginger Tabby' },
  { id: 'calico', label: 'Calico' },
  { id: 'siamese', label: 'Siamese' },
  { id: 'russian-blue', label: 'Russian Blue' },
  { id: 'void', label: 'Void Black' },
  { id: 'cream', label: 'Cream Puff' },
];

const AVATAR_KEY_PREFIX = 'meowvement_cat_avatar_';
const AVATAR_EVENT = 'meowvement:avatar-change';

export function getSavedCatAvatar(userId) {
  if (!userId) return 'initials';
  try {
    return localStorage.getItem(`${AVATAR_KEY_PREFIX}${userId}`) || 'initials';
  } catch {
    return 'initials';
  }
}

export function saveCatAvatar(userId, avatarId) {
  if (!userId) return;
  try {
    localStorage.setItem(`${AVATAR_KEY_PREFIX}${userId}`, avatarId);
    window.dispatchEvent(new CustomEvent(AVATAR_EVENT, { detail: { userId, avatarId } }));
  } catch {
    // ignore storage errors
  }
}

export const AVATAR_CHANGE_EVENT = AVATAR_EVENT;

const PALETTES = {
  tuxedo: {
    bg: '#F3E5CA',
    fur: '#26221E',
    innerEar: '#F2A399',
    eyes: '#F2B84B',
    muzzle: '#FFFDF9',
    stripes: null,
    patch: null,
  },
  ginger: {
    bg: '#FDE8C8',
    fur: '#E07A35',
    innerEar: '#F7B7A3',
    eyes: '#3F7A4C',
    muzzle: '#FFF6E8',
    stripes: '#B8541A',
    patch: null,
  },
  calico: {
    bg: '#F7ECE1',
    fur: '#FFFDF8',
    innerEar: '#F4A69E',
    eyes: '#D99426',
    muzzle: null,
    stripes: null,
    patchLeft: '#2B2520',
    patchRight: '#DF7A32',
  },
  siamese: {
    bg: '#EFE6D8',
    fur: '#EADBC4',
    innerEar: '#5A4132',
    eyes: '#3B82C4',
    muzzle: '#5A4132',
    stripes: null,
    patch: null,
  },
  'russian-blue': {
    bg: '#E2E8F0',
    fur: '#64748B',
    innerEar: '#D8A2B0',
    eyes: '#4D9B6A',
    muzzle: '#94A3B8',
    stripes: null,
    patch: null,
  },
  void: {
    bg: '#F0B65A',
    fur: '#1E1B18',
    innerEar: '#4A3D33',
    eyes: '#FACC15',
    muzzle: null,
    stripes: null,
    patch: null,
  },
  cream: {
    bg: '#FCEFD9',
    fur: '#F3D29C',
    innerEar: '#F2A79B',
    eyes: '#6B4E35',
    muzzle: '#FFF9EE',
    stripes: '#D6AC6B',
    patch: null,
  },
};

export default function CatAvatar({ avatarId = 'initials', name = '', size = 36 }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';
  const palette = PALETTES[avatarId];

  if (!palette) {
    return (
      <span
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: '#1E1C1A',
          color: '#F5EAD6',
          fontWeight: 800,
          fontSize: Math.round(size * 0.42),
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {initial}
      </span>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        flexShrink: 0,
        display: 'block',
      }}
    >
      <circle cx="32" cy="32" r="32" fill={palette.bg} />

      {/* Head & Ears */}
      <path
        d="M17 28L15 13L26 20.5C27.9 19.9 29.9 19.6 32 19.6C34.1 19.6 36.1 19.9 38 20.5L49 13L47 28C49 30.5 50 33.4 50 36.6C50 44.6 42 50 32 50C22 50 14 44.6 14 36.6C14 33.4 15 30.5 17 28Z"
        fill={palette.fur}
        stroke="#2B241D"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Calico Patches */}
      {palette.patchLeft && (
        <path
          d="M17 28L15 13L26 20.5C23 23 21 27 21 31C17.5 31 15.5 29.5 17 28Z"
          fill={palette.patchLeft}
        />
      )}
      {palette.patchRight && (
        <path
          d="M47 28L49 13L38 20.5C41 23 43 27 43 32C46.5 32 48.5 30 47 28Z"
          fill={palette.patchRight}
        />
      )}

      {/* Inner Ears */}
      <path d="M19.5 25L18.5 17L24.5 21.5Z" fill={palette.innerEar} />
      <path d="M44.5 25L45.5 17L39.5 21.5Z" fill={palette.innerEar} />

      {/* Tabby Forehead Stripes */}
      {palette.stripes && (
        <path
          d="M28 22.5V26.5M32 21.5V27M36 22.5V26.5"
          stroke={palette.stripes}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}

      {/* Muzzle / Siamese Mask */}
      {palette.muzzle && (
        <ellipse cx="32" cy="40.5" rx="9.5" ry="6.8" fill={palette.muzzle} />
      )}

      {/* Eyes */}
      <ellipse cx="24.5" cy="34" rx="3" ry="3.4" fill={palette.eyes} />
      <ellipse cx="39.5" cy="34" rx="3" ry="3.4" fill={palette.eyes} />
      <ellipse cx="24.5" cy="34" rx="1.4" ry="2.4" fill="#1B1714" />
      <ellipse cx="39.5" cy="34" rx="1.4" ry="2.4" fill="#1B1714" />
      <circle cx="23.6" cy="32.9" r="0.85" fill="#FFFFFF" />
      <circle cx="38.6" cy="32.9" r="0.85" fill="#FFFFFF" />

      {/* Nose & Mouth */}
      <path d="M30.5 38.5H33.5L32 40.3Z" fill="#F29389" />
      <path
        d="M28.8 41.6C29.9 42.9 31.3 42.9 32 41.4C32.7 42.9 34.1 42.9 35.2 41.6"
        stroke={avatarId === 'siamese' || avatarId === 'void' ? '#F5EAD6' : '#2B241D'}
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Whiskers */}
      <path
        d="M11 36.5H17.5M11.5 40H17.5M46.5 36.5H53M46.5 40H52.5"
        stroke={avatarId === 'void' ? '#574A3E' : '#2B241D'}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}