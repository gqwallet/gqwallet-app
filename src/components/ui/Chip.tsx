/**
 * Selectable chip and horizontally scrolling chip group.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { cn } from '@/utils/cn';
import { Icon } from '@/components/ui/Icon';

/** Props of {@link Chip}. */
export interface ChipProps {
  /** Visible text. */
  label: string;
  /** Whether the chip is selected. */
  isSelected?: boolean;
  /** Leading icon; a check is shown automatically when selected. */
  icon?: string;
  /** Called when the chip is pressed. */
  onClick?: () => void;
  /** Uses a segment inside a shared currency pill. */
  isSegment?: boolean;
  /** Accessible name when the visible text is not enough, e.g. to describe the action of a removable chip. */
  ariaLabel?: string;
}

/**
 * Renders a selectable chip with a lilac selected surface and a check.
 *
 * @example
 * ```tsx
 * <Chip label="PEN · Soles" isSelected onClick={selectPen} />
 * ```
 */
export function Chip({ label, isSelected = false, icon, onClick, isSegment = false, ariaLabel }: ChipProps) {
  const glyph = isSelected ? 'check' : icon;
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={ariaLabel}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 text-label whitespace-nowrap transition-colors',
        'focus-visible:outline-2 focus-visible:outline-primary',
        isSelected ? 'border-transparent bg-accent-container-strong text-content-primary' : isSegment ? 'border-transparent bg-transparent text-content-secondary hover:bg-surface-container' : 'border-line-outline bg-surface-card text-content-secondary hover:bg-surface-container',
        isSegment ? 'h-7' : 'h-[30px]',
      )}
    >
      {glyph && <Icon name={glyph} size={16} />}
      {label}
    </button>
  );
}

/** One option of a {@link ChipGroup}. */
export interface ChipOption<TValue extends string> {
  /** Option value. */
  value: TValue;
  /** Visible text. */
  label: string;
  /** Optional icon. */
  icon?: string;
}

/** Props of {@link ChipGroup}. */
export interface ChipGroupProps<TValue extends string> {
  /** Accessible name of the group. */
  label: string;
  /** Options in display order. */
  options: ChipOption<TValue>[];
  /** Selected value. */
  value: TValue | null;
  /** Called with the chosen value. */
  onChange: (value: TValue) => void;
  /** Wraps into several lines instead of sliding; used for long catalogs. */
  isWrapping?: boolean;
  /** Layout utilities. */
  className?: string;
}

/**
 * Renders a single-choice chip row that slides horizontally instead of wrapping.
 *
 * @example
 * ```tsx
 * <ChipGroup label="Moneda" options={CURRENCIES} value={currency} onChange={setCurrency} />
 * ```
 */
export function ChipGroup<TValue extends string>({ label, options, value, onChange, isWrapping = false, className }: ChipGroupProps<TValue>) {
  const isCurrency = options.length === 2 && options.some(option => option.value === 'PEN') && options.some(option => option.value === 'USD');
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex min-w-0 max-w-full', isCurrency ? 'w-fit shrink-0 gap-1 self-start rounded-full border border-line-subtle bg-surface-card p-1' : '-mx-1 gap-2 px-1', isWrapping ? 'flex-wrap' : 'overflow-x-auto [scrollbar-width:none]', className)}
    >
      {options.map((option) => (
        <Chip key={option.value} label={option.label} icon={option.icon} isSelected={option.value === value} isSegment={isCurrency} onClick={() => onChange(option.value)} />
      ))}
    </div>
  );
}
