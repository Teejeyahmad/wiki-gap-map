interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  subtitle?: string;
}

export const BRAND_NAME = 'WikiNaija';
export const BRAND_SUFFIX = 'Atlas';

const ICON_SIZES = {
  sm: 30,
  md: 36,
  lg: 68,
} as const;

export function BrandLogo({ size = 'md', showSubtitle = false, subtitle }: BrandLogoProps) {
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
        {/* Archival survey plate background */}
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="11"
          fill="var(--surface-subtle, #f8f9fa)"
          stroke="var(--border-strong, #c8ccd1)"
          strokeWidth="1.5"
        />

        {/* OSGOF corner registration ticks */}
        <path
          d="M8 13V8H13M51 8H56V13M8 51V56H13M56 51V56H51"
          stroke="var(--text-muted, #72777d)"
          strokeWidth="1.25"
          strokeLinecap="square"
        />

        {/* Subtle survey meridian & parallel hairlines */}
        <path
          d="M31 7V57M7 35H57"
          stroke="var(--border-hairline, #eaecf0)"
          strokeWidth="1"
          strokeDasharray="2 2"
        />

        {/* Cartographic Nigeria boundary silhouette */}
        <path
          d="M15 17L26 16L38 15L50 16L48 27L43 36L39 46L30 51L23 45L14 43L15 31L14 22Z"
          fill="var(--surface-elevated, #fffdf9)"
          stroke="var(--text-primary, #1e2226)"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />

        {/* Niger & Benue rivers Y-confluence */}
        <path
          d="M16 23Q24 27 31 35M47 27Q39 30 31 35M31 35L30 49"
          stroke="var(--wm-blue, #2455a4)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Abuja / FCT survey datum point */}
        <circle cx="31" cy="28" r="2.2" fill="var(--state-open, #c83228)" />

        {/* Lokoja confluence benchmark node */}
        <circle
          cx="31"
          cy="35"
          r="3.4"
          fill="var(--state-closed, #0f7a5c)"
          stroke="var(--surface-elevated, #fffdf9)"
          strokeWidth="1.4"
        />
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
