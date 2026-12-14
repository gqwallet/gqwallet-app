/**
 * Decorative studio art contained by the existing mascot stages.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Logomark } from '@/components/ui/Logomark';
import { cn } from '@/utils/cn';

/** Props accepted by {@link BrandArt}. */
export interface BrandArtProps {
  /** Approved decorative pose. */
  pose?: 'regia' | 'celebra' | 'descansa';
  /** Stage placement: heroes crop a circle; empty states use an ellipse. */
  stage?: 'hero' | 'access' | 'empty';
  /** Container layout utilities. */
  className?: string;
  /** Lets heroes place the entire clipping stage without conflicting position utilities. */
  position?: 'relative' | 'absolute';
}

/** Renders one silent, non-interactive brand illustration, clipped inside its container. */
export function BrandArt({ pose = 'regia', stage = 'hero', className, position = 'relative' }: BrandArtProps) {
  return <div aria-hidden="true" data-bonny-stage className={cn('pointer-events-none isolate shrink-0 overflow-hidden', stage === 'access' || position === 'absolute' ? 'absolute' : 'relative', stage === 'empty' ? 'h-[108px] w-[200px]' : stage === 'access' ? 'inset-x-0 bottom-0 mx-auto h-[148px] w-44 lg:h-[250px] lg:w-[300px]' : 'h-[124px] w-[150px]', className)}>
    <span className={cn('absolute -z-10 rounded-full', stage === 'empty' ? 'inset-x-0 bottom-0 h-7 bg-accent-container' : stage === 'access' ? 'inset-x-0 top-7 aspect-square bg-accent-container-strong lg:top-[49px] lg:bg-surface-card lg:opacity-85' : 'inset-x-0 top-5 aspect-square bg-accent-container-strong lg:top-6')} />
    <svg aria-hidden="true" focusable="false" viewBox={pose === 'regia' ? '0 0 97 136' : pose === 'celebra' ? '0 0 80 136' : '0 0 200 114'} className={cn('absolute left-1/2 max-w-none -translate-x-1/2 object-contain', stage === 'empty' ? 'top-0 h-24 w-[168px]' : stage === 'access' ? cn('-bottom-[22px] h-[150px] lg:-bottom-[23px] lg:h-[240px]', pose === 'celebra' ? 'w-[88px] lg:w-[141px]' : 'w-[107px] lg:w-[171px]') : pose === 'celebra' ? '-bottom-[18px] h-[126px] w-[74px]' : '-bottom-[18px] h-[126px] w-[90px] lg:-bottom-[14px] lg:h-[106px] lg:w-[76px]')}>
      {pose === 'regia' ? <>
        <rect x="6" y="6" width="14" height="14" rx="3.29" className="fill-brand-key" opacity="0.9" />
        <rect x="78" y="18" width="9" height="9" rx="2.115" className="fill-primary-container" />
        <g transform="translate(-3 34)"><Logomark size={86 / 0.8333} /></g>
      </> : pose === 'celebra' ? <>
        <rect x="4" y="4" width="12" height="12" rx="2.82" className="fill-brand-key" />
        <rect x="58" y="14" width="16" height="16" rx="3.76" className="fill-primary" opacity="0.9" />
        <rect x="30" y="24" width="8" height="8" rx="1.88" className="fill-primary-container" />
        <g transform="translate(-2 48)"><Logomark size={72 / 0.8333} /></g>
      </> : <>
        <circle cx="100" cy="62" r="42.7" strokeWidth="10.6" fill="none" className="stroke-primary-pale" />
        <rect x="118" y="80" width="26" height="26" rx="6.11" className="fill-brand-key" opacity="0.85" />
        <rect x="30" y="88" width="10" height="10" rx="2.35" className="fill-primary-container" />
        <rect x="164" y="30" width="12" height="12" rx="2.82" className="fill-primary-container" />
      </>}
    </svg>
  </div>;
}
