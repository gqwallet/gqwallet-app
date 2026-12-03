/**
 * Budget of one month and currency (FR-033, FR-034): table, define a limit and copy limits.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useCallback } from 'react';
import { useMutation } from '@/hooks/useMutation';
import { useResource } from '@/hooks/useResource';
import { budgetsService } from '@/services/budgets.service';
import { transactionsService } from '@/services/transactions.service';
import type { ApiError, Currency } from '@/types/api';
import type { Budget, BudgetCopy, BudgetStatus } from '@/types/budget';
import type { Category } from '@/types/transaction';

/** Data of the budget page. */
export interface BudgetData {
  /** Budget table. */
  status: BudgetStatus;
  /** Limits of the month by category id. */
  limits: Record<string, Budget>;
  /** Active expense categories. */
  categories: Category[];
}

/** Result of {@link useBudget}. */
export interface BudgetState {
  /** Loaded data. */
  data: BudgetData | null;
  /** Whether it is loading. */
  isLoading: boolean;
  /** Load error. */
  error: ApiError | null;
  /** Creates or updates the limit of a category; resolves whether it succeeded. */
  saveLimit: (categoryId: string, limit: number) => Promise<boolean>;
  /** Copies the limits of the visible currency from another month; resolves the result or `null`. */
  copyFrom: (fromPeriod: string) => Promise<BudgetCopy | null>;
  /** Message of the last copy failure, or `null`. */
  copyError: string | null;
  /** Clears the copy failure. */
  resetCopyError: () => void;
  /** Whether a write is in flight. */
  isSaving: boolean;
  /** Error of the last write. */
  saveError: string | null;
}

/**
 * Loads the budget table of a month and currency and exposes its write actions.
 *
 * @param period - Month `YYYY-MM`.
 * @param currency - Currency.
 * @returns Data and actions.
 * @example
 * ```ts
 * const { data, saveLimit } = useBudget('2026-06', 'PEN');
 * ```
 */
export function useBudget(period: string, currency: Currency): BudgetState {
  const { data, isLoading, error, refetch } = useResource(async (signal) => {
    const [status, limits, categories] = await Promise.all([
      budgetsService.getStatus(period, currency, signal),
      budgetsService.list(period, currency, signal),
      transactionsService.listCategories('EXPENSE', signal),
    ]);
    return {
      status,
      limits: Object.fromEntries(limits.map((budget) => [budget.categoryId, budget])),
      categories: categories.filter((category) => category.status === 'ACTIVE').sort((a, b) => a.name.localeCompare(b.name, 'es')),
    };
  }, [period, currency]);

  const write = useMutation((run: () => Promise<unknown>) => run());
  const { submit } = write;
  const saveLimit = useCallback(
    async (categoryId: string, limit: number) => {
      const existing = data?.limits[categoryId];
      const done = await submit(() => (existing ? budgetsService.update(existing.id, limit) : budgetsService.create({ categoryId, period, currency, limit })));
      if (done !== null) refetch();
      return done !== null;
    },
    [submit, data, period, currency, refetch],
  );
  const copy = useMutation((fromPeriod: string) => budgetsService.copy(fromPeriod, period, currency));
  const { submit: submitCopy, reset: resetCopyError } = copy;
  const copyFrom = useCallback(
    async (fromPeriod: string) => {
      const result = await submitCopy(fromPeriod);
      if (result) refetch();
      return result;
    },
    [submitCopy, refetch],
  );
  return {
    data, isLoading, error, saveLimit, copyFrom, resetCopyError, isSaving: write.isSubmitting || copy.isSubmitting,
    copyError: copy.error ? 'No pudimos copiar los límites. Inténtalo de nuevo.' : null,
    saveError: write.error ? 'Ingresa un número mayor o igual a 0.' : null,
  };
}
