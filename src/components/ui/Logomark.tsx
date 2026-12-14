/**
 * Theme-aware Quedena Studio ring, growth bars and key.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

/** Props of {@link Logomark}. */
export interface LogomarkProps {
  /** Square size in pixels. */
  size?: number;
  /** Layout utilities for embedded artwork. */
  className?: string;
  /** Draws the mark in white for primary or dark backgrounds. */
  isInverse?: boolean;
}

/** Renders a decorative brand mark using the current appearance tokens. */
export function Logomark({ size = 36, className, isInverse = false }: LogomarkProps) {
  const ring = isInverse ? 'stroke-white' : 'stroke-primary';
  const bar = isInverse ? 'fill-white/70' : 'fill-brand-key';
  const tallBar = isInverse ? 'fill-white' : 'fill-content-primary';
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width={size} height={size} className={className} aria-hidden="true" focusable="false">
    <circle cx="100" cy="100" r="60.83" strokeWidth="45" fill="none" className={ring} />
    <rect x="79" y="104" width="12" height="20" rx="6" className={bar} />
    <rect x="95" y="92" width="12" height="32" rx="6" className={bar} />
    <rect x="111" y="78" width="12" height="46" rx="6" className={tallBar} />
    <rect x="130" y="130" width="56.67" height="56.67" rx="13.33" className="fill-brand-key" />
  </svg>;
}
