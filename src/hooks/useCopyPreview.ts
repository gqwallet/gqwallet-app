/**
 * Counts what copying the limits of another month would create (FR-033).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { budgetsService } from '@/services/budgets.service';
import { useResource } from '@/hooks/useResource';
import type { ApiError, Currency } from '@/types/api';

/** Preview of a copy between months, for one currency. */
export interface CopyPreview {
  /** Limits in the source month. */
  source: number;
  /** Limits already defined in the target month. */
  existing: number;
  /** Limits that will be created. */
  toCreate: number;
}

/** Result of {@link useCopyPreview}. */
export interface CopyPreviewState {
  /** Counts, `null` while loading or after a failure. */
  counts: CopyPreview | null;
  /** Whether the counts are loading. */
  isLoading: boolean;
  /** Last failure, so the dialog can offer a retry instead of failing silently. */
  error: ApiError | null;
  /** Repeats the request. */
  retry: () => void;
}

/**
 * Loads the limits of both months in the visible currency and counts what a copy would create.
 *
 * @param fromPeriod - Source month `YYYY-MM`, or `null` to skip loading.
 * @param toPeriod - Target month `YYYY-MM`.
 * @param currency - Visible currency; the copy only touches it.
 * @returns Counts, loading flag, error and retry action.
 * @example
 * ```ts
 * const { counts } = useCopyPreview('2026-11', '2026-12', 'PEN');
 * ```
 */
export function useCopyPreview(fromPeriod: string | null, toPeriod: string, currency: Currency): CopyPreviewState {
  const key = `${fromPeriod}|${toPeriod}|${currency}`;
  const { data, isLoading, error, refetch } = useResource(
    fromPeriod === null
      ? null
      : async (signal) => {
          const [source, target] = await Promise.all([budgetsService.list(fromPeriod, currency, signal), budgetsService.list(toPeriod, currency, signal)]);
          const existing = new Set(target.map((budget) => budget.categoryId));
          return { key, counts: { source: source.length, existing: target.length, toCreate: source.filter((budget) => !existing.has(budget.categoryId)).length } };
        },
    [fromPeriod, toPeriod, currency],
  );
  // `useResource` keeps the previous data while reloading; hide counts of another month or after a failure.
  const isCurrent = data?.key === key && fromPeriod !== null;
  return { counts: error || isLoading || !isCurrent ? null : data.counts, isLoading: isLoading || (fromPeriod !== null && !isCurrent && !error), error, retry: refetch };
}
