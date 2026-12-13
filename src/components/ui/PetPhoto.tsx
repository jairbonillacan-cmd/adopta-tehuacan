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
 * y respaldo visual neutro adaptado a modo claro y OLED oscuro.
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
        className={`flex flex-col items-center justify-center bg-surface-subtle text-accent ${className}`}
      >
        <PawPrint className="h-6 w-6 opacity-85" strokeWidth={1.5} aria-hidden="true" />
        <span className="mt-1 font-mono text-xs font-medium text-ink-secondary">{initial}</span>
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
      decoding={loading === 'lazy' ? 'async' : 'sync'}
      fetchPriority={fetchPriority}
      onError={() => setFailedSrc(safeSrc)}
      className={className}
    />
  );
}
