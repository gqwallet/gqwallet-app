/**
 * Decorative access-screen ring and key motif.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

interface PatternTile {
  left: number;
  top: number;
  width: number;
  height: number;
  rotation: number;
}

const DESKTOP: PatternTile[] = [
  { left: 272.19, top: 60, width: 141.938, height: 122.677, rotation: 18 },
  { left: 720, top: 0.95, width: 116.985, height: 104.822, rotation: -24 },
  { left: 1166.22, top: 90, width: 144.494, height: 116.407, rotation: 8 },
  { left: 520, top: 238.05, width: 134.928, height: 128.298, rotation: -35 },
  { left: 917.75, top: 330, width: 148.206, height: 135.802, rotation: 28 },
  { left: 1300, top: 395.15, width: 111.364, height: 94.393, rotation: -15 },
  { left: 340, top: 532.56, width: 149.699, height: 124.281, rotation: -12 },
  { left: 713.54, top: 620, width: 134.928, height: 128.298, rotation: 35 },
  { left: 1150, top: 643.66, width: 148.206, height: 135.802, rotation: -28 },
  { left: 545.03, top: 800, width: 108.872, height: 90.386, rotation: 12 },
  { left: 60, top: 383.06, width: 129.19, height: 113.053, rotation: -20 },
  { left: 29.57, top: 780, width: 117.434, height: 105.826, rotation: 25 },
];

const MOBILE: PatternTile[] = [
  { left: 22.63, top: 90, width: 98.111, height: 83.713, rotation: 16 },
  { left: 250, top: 33.03, width: 86.986, height: 77.04, rotation: -22 },
  { left: 118.5, top: 300, width: 104.246, height: 96.56, rotation: 30 },
  { left: 290, top: 402.58, width: 82.925, height: 69.814, rotation: -14 },
  { left: 30, top: 529.57, width: 88.076, height: 79.369, rotation: -25 },
  { left: 198.45, top: 680, width: 100.481, height: 87.93, rotation: 20 },
  { left: 110, top: 767.5, width: 80.283, height: 65.682, rotation: -10 },
];

function Tile({ items, className }: { items: PatternTile[]; className: string }) {
  return <div className={className}>{items.map((tile, index) => <span key={index} className="absolute flex items-center justify-center" style={{ left: tile.left, top: tile.top, width: tile.width, height: tile.height }}>
    <svg viewBox="0 0 120 90" aria-hidden="true" focusable="false" className="block size-full shrink-0" style={{ transform: `rotate(${tile.rotation}deg)` }}>
      <circle cx="56" cy="42" r="24.3" strokeWidth="11.4" fill="none" className="stroke-primary" opacity="0.07" />
      <rect x="72" y="58" width="20" height="20" rx="5" className="fill-brand-key" opacity="0.22" />
    </svg>
  </span>)}</div>;
}

/**
 * Renders decorative studio tiles at the existing access-screen positions and sizes.
 * @example
 * ```tsx
 * <MoneyPattern />
 * ```
 */
export function MoneyPattern() {
  return <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    <Tile items={MOBILE} className="relative h-[874px] w-[402px] lg:hidden" />
    <Tile items={DESKTOP} className="relative hidden h-[900px] w-[1440px] lg:block" />
  </div>;
}
