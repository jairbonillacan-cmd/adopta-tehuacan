import { useState } from 'react';
import { PawPrint } from 'lucide-react';
import { safeImageUrl } from '../../lib/sanitize';

interface PetPhotoProps {
  src: string;
  alt: string;
  name: string;
  width: number;
  height: number;
  className?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low';
}

/**
 * Imagen de mascota con dimensiones explícitas (CLS = 0), validación de URL segura
 * y respaldo visual cálido en caso de enlace roto o sin conexión (break-ui).
 */
export function PetPhoto({
  src,
  alt,
  name,
  width,
  height,
  className = '',
  loading,
  fetchPriority,
}: PetPhotoProps) {
  const safeSrc = safeImageUrl(src, '');
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const broken = !safeSrc || failedSrc === safeSrc;

  if (broken) {
    const initial = name.trim().slice(0, 1).toUpperCase() || 'M';
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-peach-100 text-brand-ink ${className}`}
      >
        <PawPrint className="h-6 w-6 opacity-80" strokeWidth={1.5} aria-hidden="true" />
        <span className="mt-1 text-xs font-medium text-ink-secondary">{initial}</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding={fetchPriority === 'high' ? 'sync' : 'async'}
      fetchPriority={fetchPriority}
      onError={() => setFailedSrc(safeSrc)}
      className={className}
    />
  );
}
