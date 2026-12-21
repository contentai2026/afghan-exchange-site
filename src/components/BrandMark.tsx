import { CURRENCIES, CurrencyCode } from '../types/exchange';

export function BrandMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="12" fill="#0B1F3A" />
      <path
        d="M24 8L38 24L24 40L10 24L24 8Z"
        stroke="#059669"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M24 14L32.5 24L24 34L15.5 24L24 14Z"
        fill="#059669"
        fillOpacity="0.22"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 24H28.5M24 19.5L28.5 24L24 28.5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Clean geometric SVG flag badge for the 4 supported currencies.
 */
export function CurrencyFlag({
  code,
  className = 'w-7 h-7',
}: {
  code: CurrencyCode;
  className?: string;
}) {
  const [c1, c2, c3] = CURRENCIES[code].flagColors;

  if (code === CurrencyCode.EUR) {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${className} rounded-full shrink-0 border border-slate-200`}
        aria-hidden="true"
      >
        <rect width="32" height="32" fill="#1E3A8A" />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const cx = 16 + Math.cos(rad) * 8.5;
          const cy = 16 + Math.sin(rad) * 8.5;
          return <circle key={deg} cx={cx} cy={cy} r="1.4" fill="#FACC15" />;
        })}
      </svg>
    );
  }

  if (code === CurrencyCode.USD) {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${className} rounded-full shrink-0 border border-slate-200`}
        aria-hidden="true"
      >
        <rect width="32" height="32" fill="#FFFFFF" />
        <rect y="0" width="32" height="4.5" fill="#B91C1C" />
        <rect y="9" width="32" height="4.5" fill="#B91C1C" />
        <rect y="18" width="32" height="4.5" fill="#B91C1C" />
        <rect y="27" width="32" height="5" fill="#B91C1C" />
        <rect width="16" height="17" fill="#1E3A8A" />
        <circle cx="5" cy="5" r="1" fill="#FFFFFF" />
        <circle cx="11" cy="5" r="1" fill="#FFFFFF" />
        <circle cx="8" cy="8.5" r="1" fill="#FFFFFF" />
        <circle cx="5" cy="12" r="1" fill="#FFFFFF" />
        <circle cx="11" cy="12" r="1" fill="#FFFFFF" />
      </svg>
    );
  }

  if (code === CurrencyCode.AFN) {
    return (
      <svg
        viewBox="0 0 32 32"
        className={`${className} rounded-full shrink-0 border border-slate-200`}
        aria-hidden="true"
      >
        <rect width="11" height="32" x="0" fill={c1} />
        <rect width="10" height="32" x="11" fill={c2} />
        <rect width="11" height="32" x="21" fill={c3} />
        <circle cx="16" cy="16" r="3.6" stroke="#FFFFFF" strokeWidth="1.2" fill="none" />
      </svg>
    );
  }

  // IRT
  return (
    <svg
      viewBox="0 0 32 32"
      className={`${className} rounded-full shrink-0 border border-slate-200`}
      aria-hidden="true"
    >
      <rect width="32" height="11" y="0" fill={c1} />
      <rect width="32" height="10" y="11" fill={c2} />
      <rect width="32" height="11" y="21" fill={c3} />
      <circle cx="16" cy="16" r="2.2" fill="#B91C1C" fillOpacity="0.85" />
    </svg>
  );
}
