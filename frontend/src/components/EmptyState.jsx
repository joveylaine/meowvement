export default function EmptyState({ title, subtitle, action }) {
  return (
    <div className="empty-state-card">
      <svg
        className="empty-cat-svg"
        width="136"
        height="120"
        viewBox="0 0 136 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Soft warm shadow under box */}
        <ellipse cx="68" cy="111" rx="46" ry="6" fill="#E8DAC6" />

        {/* Cat Ears */}
        <path d="M44 45L40 22L57 35Z" fill="#1E1C1A" stroke="#1E1C1A" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M92 45L96 22L79 35Z" fill="#1E1C1A" stroke="#1E1C1A" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M45 41L43 27L54 36Z" fill="#F0B65A" />
        <path d="M91 41L93 27L82 36Z" fill="#F0B65A" />

        {/* Cat Head Peeping Over Box */}
        <path
          d="M41 58C41 41 52 32 68 32C84 32 95 41 95 58H41Z"
          fill="#1E1C1A"
        />

        {/* Golden Eyes */}
        <circle cx="57" cy="46" r="4.5" fill="#F0B65A" />
        <circle cx="79" cy="46" r="4.5" fill="#F0B65A" />
        <circle cx="58" cy="45" r="1.6" fill="#FFFFFF" />
        <circle cx="80" cy="45" r="1.6" fill="#FFFFFF" />

        {/* Cute Nose & Whiskers */}
        <path d="M65.5 51.5H70.5L68 54.5Z" fill="#F0B65A" />
        <path d="M33 48L44 50M32 53L44 53" stroke="#6B655E" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M103 48L92 50M104 53L92 53" stroke="#6B655E" strokeWidth="1.8" strokeLinecap="round" />

        {/* Cardboard Box Body */}
        <rect x="28" y="58" width="80" height="50" rx="6" fill="#E3B97E" stroke="#C98A1E" strokeWidth="2.5" />
        {/* Box Flaps */}
        <path d="M28 58L20 69L52 73L58 58H28Z" fill="#F3E6D4" stroke="#C98A1E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M108 58L116 69L84 73L78 58H108Z" fill="#F3E6D4" stroke="#C98A1E" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Box Center Tape / Seam */}
        <line x1="68" y1="58" x2="68" y2="108" stroke="#C98A1E" strokeWidth="2" strokeDasharray="4 3" />

        {/* Little Paws Resting on Box Rim */}
        <rect x="46" y="54" width="13" height="9" rx="4.5" fill="#1E1C1A" stroke="#F0B65A" strokeWidth="1.5" />
        <rect x="77" y="54" width="13" height="9" rx="4.5" fill="#1E1C1A" stroke="#F0B65A" strokeWidth="1.5" />
      </svg>

      <h3 className="empty-state-title">{title}</h3>
      {subtitle && <p className="empty-state-sub">{subtitle}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}