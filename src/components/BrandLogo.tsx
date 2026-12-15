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
      {/* Notion-inspired crisp 3D-offset monochrome cube mark */}
      <path
        d="M6.5 6.5L10.5 3.5H29.5L32.5 6.5V28.5L28.5 32.5H7.5L4.5 29.5V9.5L6.5 6.5Z"
        fill="var(--bg-surface)"
        stroke="var(--text-primary)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M5 9L28 9L32 6"
        stroke="var(--text-primary)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.35"
      />
      {/* Clean geometric C */}
      <path
        d="M15.4 15.2H11.5L9.8 16.9V22.1L11.5 23.8H15.4"
        stroke="var(--text-primary)"
        strokeWidth="2.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      {/* Clean ++ */}
      <path
        d="M19.8 17.3V21.7M17.6 19.5H22M25.4 17.3V21.7M23.2 19.5H27.6"
        stroke="var(--text-primary)"
        strokeWidth="2.0"
        strokeLinecap="square"
      />
    </svg>
  );
}
