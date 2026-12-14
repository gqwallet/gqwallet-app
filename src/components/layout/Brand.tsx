/**
 * GQWallet lockup with the theme-aware studio mark and product name.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Logomark } from '@/components/ui/Logomark';
import { cn } from '@/utils/cn';

/** Props of {@link Brand}. */
export interface BrandProps {
  /** Renders white on dark backgrounds. */
  isInverse?: boolean;
  /** Hides the product name. */
  isMarkOnly?: boolean;
  /** Layout utilities. */
  className?: string;
  /** Uses the larger lockup of the public access screens. */
  size?: 'default' | 'large';
}

/**
 * Renders the product logo with colors supplied by the current appearance tokens.
 *
 * @example
 * ```tsx
 * <Brand />
 * ```
 */
export function Brand({ isInverse = false, isMarkOnly = false, className, size = 'default' }: BrandProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className={cn('relative flex shrink-0 items-center justify-center', size === 'large' ? 'h-11 w-14' : 'h-9 w-11')}>
        <Logomark size={size === 'large' ? 44 : 36} isInverse={isInverse} className="max-w-full shrink-0" />
      </span>
      {!isMarkOnly && <span className={cn(size === 'large' ? 'text-headline' : 'text-title', isInverse ? 'text-content-on-primary' : 'text-content-primary')}><span className="font-bold">GQ</span><span className="font-normal">Wallet</span></span>}
    </span>
  );
}
