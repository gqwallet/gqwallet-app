/**
 * Vertical bar chart with an optional threshold line, drawn with plain elements.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { cn } from '@/utils/cn';

/** Tone of a bar. */
export type BarTone = 'success' | 'danger' | 'primary';

const FILL: Record<BarTone, string> = {
  success: 'bg-linear-to-t from-secondary to-chart-2',
  danger: 'bg-linear-to-t from-danger to-tertiary',
  primary: 'bg-linear-to-t from-primary to-chart-5',
};

/** One bar of {@link BarChart}. */
export interface BarDatum {
  /** Axis label. */
  label: string;
  /** Value, or `null` to show the empty text. */
  value: number | null;
  /** Text above the bar. */
  valueLabel?: string;
  /** Bar tone. */
  tone?: BarTone;
}

/** Props of {@link BarChart}. */
export interface BarChartProps {
  /** Accessible description. */
  label: string;
  /** Bars in order. */
  data: BarDatum[];
  /** Threshold drawn as a red line. */
  threshold?: number;
  /** Text shown for bars without value. */
  emptyText?: string;
  /** Unit caption above the plot, as used by monthly reports. */
  caption?: string;
  /** Fits the available width without horizontal scroll, as in report detail dialogs; value labels shrink when there are many bars. */
  isCompact?: boolean;
}

/**
 * Renders the bars scaled to the largest value (or the threshold); it scrolls horizontally on small screens.
 *
 * @example
 * ```tsx
 * <BarChart label="Carga de deuda" data={months} threshold={7} emptyText="Sin ingresos" />
 * ```
 */
export function BarChart({ label, data, threshold, emptyText = '—', caption, isCompact = false }: BarChartProps) {
  const max = Math.max(threshold ?? 0, ...data.map((datum) => datum.value ?? 0)) || 1;
  return (
    <figure aria-label={label} className={cn('overflow-x-auto', !isCompact && '-mx-4 px-4 lg:mx-0 lg:px-0')}>
      {caption && <figcaption className="mb-1.5 text-caption text-content-muted">{caption}</figcaption>}
      <div className={cn('relative flex items-end gap-2.5', isCompact ? 'h-[150px]' : 'h-[150px] min-w-[560px]')}>
        {threshold !== undefined && <div aria-hidden="true" className="absolute inset-x-0 z-10 h-px bg-danger" style={{ bottom: `${(threshold / max) * 126}px` }} />}
        {data.map((datum) => (
          <div key={datum.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className={cn('whitespace-nowrap tabular-nums', isCompact && data.length > 6 ? 'text-[10px]' : 'text-caption', datum.value === null ? 'text-content-muted' : 'text-content-secondary transition-colors group-hover:text-content-primary')}>
              {datum.value === null ? emptyText : datum.valueLabel}
            </span>
            <div className="flex h-[126px] w-full max-w-12 items-end overflow-hidden rounded-[10px] bg-surface-container">
              {datum.value !== null && (
                <div
                  className={cn('w-full rounded-[10px] transition-[filter] motion-safe:duration-200 group-hover:brightness-110', FILL[datum.tone ?? 'primary'])}
                  style={{ height: `${Math.max(0, (datum.value / max) * 126)}px` }}
                />
              )}
            </div>
          </div>
        ))}
      </div>
      <div className={cn('mt-1.5 flex gap-2.5', !isCompact && 'min-w-[560px]')}>{data.map(datum => <span key={datum.label} className="flex-1 text-center text-caption text-content-muted">{datum.label}</span>)}</div>
    </figure>
  );
}
