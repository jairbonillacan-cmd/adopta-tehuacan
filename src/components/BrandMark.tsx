interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Emblema geométrico plano de @adoptaunamascotita_th (nariz de corazón + bigotes):
 * usa `currentColor` y `var(--accent)` para integrarse limpio en modo claro y OLED oscuro.
 */
export function BrandMark({ size = 28, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M50 57 C46 52 32 44 32 33 C32 26 37.5 21 43.5 21 C47.2 21 49.2 23.3 50 25.8 C50.8 23.3 52.8 21 56.5 21 C62.5 21 68 26 68 33 C68 44 54 52 50 57 Z"
        fill="currentColor"
      />
      <path
        d="M50 57 C50 67 42 74 34 74 C27 74 22 70 20 65"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M50 57 C50 67 58 74 66 74 C73 74 78 70 80 65"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M12 36 L27 39" stroke="currentColor" strokeOpacity="0.65" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M10 47 L26 47" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M14 58 L28 54" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M88 36 L73 39" stroke="currentColor" strokeOpacity="0.65" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M90 47 L74 47" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M86 58 L72 54" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round" />
    </svg>
  );
}
