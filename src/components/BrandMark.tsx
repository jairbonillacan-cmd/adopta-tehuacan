interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 36, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="60" cy="60" r="56" fill="#FFFFFF" stroke="#111111" strokeWidth="4" />
      <path
        d="M60 66 C56 61 42 53 42 42 C42 35 47.5 30 53.5 30 C57.2 30 59.2 32.3 60 34.8 C60.8 32.3 62.8 30 66.5 30 C72.5 30 78 35 78 42 C78 53 64 61 60 66 Z"
        fill="#111111"
      />
      <path d="M60 66 C60 76 52 82 44 82 C37 82 32 78 30 73" stroke="#111111" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M60 66 C60 76 68 82 76 82 C83 82 88 78 90 73" stroke="#111111" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M22 44 L36 47" stroke="#F58220" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M20 55 L35 55" stroke="#111111" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M24 66 L37 62" stroke="#111111" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M98 44 L84 47" stroke="#F58220" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M100 55 L85 55" stroke="#111111" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M96 66 L83 62" stroke="#111111" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
