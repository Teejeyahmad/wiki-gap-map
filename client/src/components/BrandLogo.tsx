interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  subtitle?: string;
}

export const BRAND_NAME = 'WikiNaija';
export const BRAND_SUFFIX = 'Atlas';

const ICON_SIZES = {
  sm: 28,
  md: 34,
  lg: 64,
} as const;

export function BrandLogo({
  size = 'md',
  showSubtitle = false,
  subtitle,
}: BrandLogoProps) {
  const px = ICON_SIZES[size];

  return (
    <div className={`brand-logo brand-logo--${size}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="brand-logo__mark"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wn-ring" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3366cc" />
            <stop offset="100%" stopColor="#14866d" />
          </linearGradient>
        </defs>

        {/* Outer cartographic meridian ring */}
        <circle
          cx="32"
          cy="32"
          r="28"
          stroke="url(#wn-ring)"
          strokeWidth="2.5"
          strokeDasharray="4 3"
          opacity="0.55"
        />
        <circle cx="32" cy="32" r="22" fill="var(--surface-elevated, #111827)" />

        {/* Wikimedia-inspired community knowledge arcs */}
        <path
          d="M16 40C16 31.1634 23.1634 24 32 24C40.8366 24 48 31.1634 48 40"
          stroke="#14866d"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M21.5 42.5C21.5 36.701 26.201 32 32 32C37.799 32 42.5 36.701 42.5 42.5"
          stroke="#3366cc"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Central Wikimedia head node */}
        <circle cx="32" cy="17.5" r="4.5" fill="#3366cc" />

        {/* Live gap beacon dot at center */}
        <circle cx="32" cy="42" r="4" fill="#d73333" />
      </svg>

      <div className="brand-logo__text">
        <span className="brand-logo__title">
          {BRAND_NAME} <em>{BRAND_SUFFIX}</em>
        </span>
        {showSubtitle && (
          <span className="brand-logo__subtitle">
            {subtitle ?? 'Nigerian Language Coverage · Live'}
          </span>
        )}
      </div>
    </div>
  );
}