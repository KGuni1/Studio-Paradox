import type { PropCategory } from '../game/types';

export function CraterDropLogo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 112"
      className={className}
      role="img"
      aria-label="Crater Drop"
    >
      {/* Vortex Crest Emblem */}
      <g transform="translate(46, 56)">
        <circle cx="0" cy="0" r="38" fill="#0F1B2D" stroke="#F59E0B" strokeWidth="5" />
        <circle cx="0" cy="0" r="26" fill="#080E19" stroke="#FBBF24" strokeWidth="2.5" strokeDasharray="10 6" />
        <circle cx="0" cy="0" r="14" fill="#03060C" />
        <path
          d="M -22 -14 A 26 26 0 0 1 18 -18"
          fill="none"
          stroke="#FEF3C7"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M 22 14 A 26 26 0 0 1 -18 18"
          fill="none"
          stroke="#F97316"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="0" cy="0" r="4.5" fill="#FBBF24" />
      </g>

      {/* CRATER */}
      <text
        x="100"
        y="52"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontWeight="800"
        fontSize="44"
        letterSpacing="-1"
        fill="#FFFDF7"
        stroke="#0B1524"
        strokeWidth="7"
        paintOrder="stroke fill"
      >
        CRATER
      </text>

      {/* DROP */}
      <text
        x="102"
        y="94"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontWeight="800"
        fontSize="42"
        letterSpacing="2"
        fill="#FBBF24"
        stroke="#0B1524"
        strokeWidth="7"
        paintOrder="stroke fill"
      >
        DROP
      </text>
    </svg>
  );
}

export function PropIcon({ category, className = 'w-5 h-5' }: { category: PropCategory; className?: string }) {
  switch (category) {
    case 'crate':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2.5" fill="#D97706" stroke="#111827" strokeWidth="2" />
          <line x1="6" y1="6" x2="18" y2="18" stroke="#78350F" strokeWidth="2.2" />
          <rect x="6" y="6" width="12" height="12" fill="none" stroke="#FEF3C7" strokeWidth="1.2" opacity="0.65" />
        </svg>
      );
    case 'cone':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="18" width="16" height="3.5" rx="1" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
          <path d="M12 3 L18 18 H6 Z" fill="#F97316" stroke="#111827" strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="9" y1="11" x2="15" y2="11" stroke="#FFFDF7" strokeWidth="2.2" />
        </svg>
      );
    case 'umbrella':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <line x1="12" y1="11" x2="12" y2="21" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M3 13 C3 7.5 7 4 12 4 C17 4 21 7.5 21 13 Z" fill="#F43F5E" stroke="#111827" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 13 C9 8 10.5 4.5 12 4 C13.5 4.5 15 8 15 13 Z" fill="#FFFDF7" />
        </svg>
      );
    case 'lamp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="8.5" y="19" width="7" height="2.6" rx="1" fill="#334155" stroke="#0F172A" strokeWidth="1.4" />
          <line x1="12" y1="9" x2="12" y2="19" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="12" cy="7" r="4" fill="#FDE047" stroke="#0F172A" strokeWidth="1.8" />
          <path d="M8 5.2 Q12 2.2 16 5.2 Z" fill="#1E293B" />
        </svg>
      );
    case 'scooter':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="6.5" cy="17.5" r="2.6" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.2" />
          <circle cx="17.5" cy="17.5" r="2.6" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.2" />
          <path d="M6.5 15.5 H14 L16.2 9 H18.8" fill="none" stroke="#06B6D4" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="6" y="11.5" width="5.5" height="3.2" rx="1.2" fill="#0EA5E9" stroke="#0F172A" strokeWidth="1.4" />
          <circle cx="17.6" cy="9" r="1.4" fill="#FEF08A" stroke="#0F172A" strokeWidth="1" />
        </svg>
      );
    case 'tree':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="10" y="16" width="4" height="5" fill="#7C4F27" stroke="#111827" strokeWidth="1.5" />
          <path d="M12 3 L19 13 H5 Z" fill="#22C55E" stroke="#111827" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 8 L20 17 H4 Z" fill="#16A34A" stroke="#111827" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'car':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M4 13 L6.5 7.5 H17.5 L20 13 V17.5 H4 Z" fill="#3B82F6" stroke="#111827" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="7.5" y="9" width="9" height="3.2" rx="1" fill="#BAE6FD" />
          <circle cx="7.5" cy="18" r="2.2" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.1" />
          <circle cx="16.5" cy="18" r="2.2" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.1" />
        </svg>
      );
    case 'kiosk':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="11" width="16" height="9" fill="#B47B44" stroke="#111827" strokeWidth="1.8" />
          <path d="M2.5 11 L4.5 5 H19.5 L21.5 11 Z" fill="#E11D48" stroke="#111827" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="9.5" y="5.5" width="5" height="5" fill="#FFFDF7" />
        </svg>
      );
    case 'van':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 7.5 H15.5 L20.5 11.5 V17.5 H3 Z" fill="#F59E0B" stroke="#111827" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="4.5" y="9" width="9" height="4.5" fill="#FFFDF7" />
          <circle cx="7.5" cy="18" r="2.2" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.1" />
          <circle cx="16.5" cy="18" r="2.2" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.1" />
        </svg>
      );
    case 'house':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="11" width="14" height="9.5" fill="#FEF3C7" stroke="#111827" strokeWidth="1.8" />
          <path d="M3 12 L12 4 L21 12 Z" fill="#C2410C" stroke="#111827" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="10" y="14.5" width="4" height="6" fill="#7C4F27" />
        </svg>
      );
    case 'landmark':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="7" y="10" width="10" height="11" fill="#FEF3C7" stroke="#111827" strokeWidth="1.8" />
          <path d="M6 10 L12 2.5 L18 10 Z" fill="#2B8A78" stroke="#111827" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="14" r="2.4" fill="#FACC15" stroke="#111827" strokeWidth="1.2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8" fill="#38BDF8" stroke="#111827" strokeWidth="2" />
        </svg>
      );
  }
}

export function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#F59E0B" stroke="#111827" strokeWidth="2" />
      <circle cx="12" cy="12" r="6.2" fill="#FDE68A" stroke="#B45309" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="2.2" fill="#D97706" />
    </svg>
  );
}

export function StarIcon({ filled, className = 'w-5 h-5' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.8 L14.9 8.6 L21.3 9.5 L16.6 14 L17.7 20.4 L12 17.4 L6.3 20.4 L7.4 14 L2.7 9.5 L9.1 8.6 Z"
        fill={filled ? '#FACC15' : '#1E293B'}
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MagnetIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M6 5 V12 A6 6 0 0 0 18 12 V5 H14.5 V12 A2.5 2.5 0 0 1 9.5 12 V5 Z"
        fill="#38BDF8"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="6" y="4" width="3.5" height="3.2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
      <rect x="14.5" y="4" width="3.5" height="3.2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
    </svg>
  );
}

export function FreezeIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#0EA5E9" stroke="#0F172A" strokeWidth="1.8" />
      <path d="M12 6 V18 M6 12 H18 M8 8 L16 16 M16 8 L8 16" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function GrowIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.8" />
      <path d="M12 7 L16 11 H13.5 V17 H10.5 V11 H8 Z" fill="#FFFDF7" stroke="#0F172A" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function SoundIcon({ muted, className = 'w-5 h-5' }: { muted: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 9.5 H8.5 L14 5 V19 L8.5 14.5 H4 Z" fill="#FFFDF7" stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round" />
      {muted ? (
        <path d="M17 9 L21 15 M21 9 L17 15" stroke="#FB7185" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path d="M17 9 A4.2 4.2 0 0 1 17 15 M19.5 6.8 A7.5 7.5 0 0 1 19.5 17.2" fill="none" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function PauseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="6" y="5" width="4.5" height="14" rx="1.2" fill="#FFFDF7" stroke="#0F172A" strokeWidth="1.5" />
      <rect x="13.5" y="5" width="4.5" height="14" rx="1.2" fill="#FFFDF7" stroke="#0F172A" strokeWidth="1.5" />
    </svg>
  );
}

export function RestartIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M19 12 A7 7 0 1 1 16.5 6.6 L19 4.5 V10 H13.5 L15.7 8.1"
        fill="none"
        stroke="#FFFDF7"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
