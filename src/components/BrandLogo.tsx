interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'h-8 w-8' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Outer hexagonal shield */}
      <polygon
        points="18,1.5 32.3,9.75 32.3,26.25 18,34.5 3.7,26.25 3.7,9.75"
        fill="var(--bg-code)"
        stroke="var(--accent-primary)"
        strokeWidth="1.6"
        strokeLinejoin="miter"
      />
      {/* Subtle right-half geometric facet */}
      <polygon
        points="18,4.2 29.9,11.1 29.9,24.9 18,31.8"
        fill="var(--accent-primary-soft)"
      />
      {/* Inner chamfer frame */}
      <polygon
        points="18,4.2 29.9,11.1 29.9,24.9 18,31.8 6.1,24.9 6.1,11.1"
        stroke="var(--border-strong)"
        strokeWidth="0.9"
      />
      {/* Angular C */}
      <path
        d="M15.8 12.6H11.6L9.4 14.8V21.2L11.6 23.4H15.8"
        stroke="var(--text-primary)"
        strokeWidth="2.3"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      {/* Dual ++ marks */}
      <path
        d="M20.2 15.6V20.4M17.8 18H22.6M25.8 15.6V20.4M23.4 18H28.2"
        stroke="var(--accent-primary)"
        strokeWidth="2.1"
        strokeLinecap="square"
      />
    </svg>
  );
}
