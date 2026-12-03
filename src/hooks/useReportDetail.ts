/**
 * Detail of one category or merchant of a report: totals, monthly trend and its movements (S5).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useInfiniteList } from '@/hooks/useInfiniteList';
import { useResource } from '@/hooks/useResource';
import { accountsService } from '@/services/accounts.service';
import { cardsService } from '@/services/cards.service';
import { transactionsService } from '@/services/transactions.service';
import type { Currency } from '@/types/api';
import type { ReportDetail, TransactionNature } from '@/types/transaction';
import { categoryIcon } from '@/utils/categoryIcons';
import { formatMoney, formatShortDate, periodRange } from '@/utils/format';

/** Ranking row whose movements are listed. */
export interface ReportDetailTarget {
  /** Category or merchant ranking. */
  kind: 'category' | 'merchant';
  /** Category id or exact merchant name, as returned by the report. */
  key: string;
  /** Name shown while the detail loads. */
  label: string;
}

/** Report period and filters the detail inherits. */
export interface ReportDetailScope {
  /** Income or expense report. */
  nature: TransactionNature;
  /** Year. */
  year: number;
  /** Month 1 to 12; whole year when omitted. */
  month?: number;
  /** Currency of the report. */
  currency: Currency;
}

/** Movement ready to render in the detail list. */
export interface ReportDetailRow {
  /** Movement identifier. */
  id: string;
  /** Category name. */
  title: string;
  /** Merchant or description, payment means and date. */
  detail: string;
  /** Category icon. */
  icon: string;
  /** Positive amount. */
  amount: number;
  /** Currency. */
  currency: Currency;
  /** Whether it is an income. */
  isIncome: boolean;
  /** Whether `amount` is the portion of a split expense. */
  isSplit: boolean;
}

/** Result of {@link useReportDetail}. */
export interface ReportDetailState {
  /** Totals and trend, `null` until loaded. */
  detail: ReportDetail | null;
  /** Whether the totals are loading. */
  isLoading: boolean;
  /** Whether the totals failed. */
  hasError: boolean;
  /** Repeats the totals request. */
  retry: () => void;
  /** Movements loaded so far, newest first. */
  rows: ReportDetailRow[];
  /** Whether another page of movements exists. */
  hasMore: boolean;
  /** Whether a later page is loading. */
  isLoadingMore: boolean;
  /** Whether loading movements failed; `loadMore` retries. */
  hasRowsError: boolean;
  /** Loads the next page, or retries a failed one. */
  loadMore: () => void;
}

const PAGE_SIZE = 10;

/**
 * Loads the detail of a ranking row; nothing is requested while `target` is `null`.
 *
 * @param target - Selected ranking row, or `null` when the dialog is closed.
 * @param scope - Nature, period and currency of the report.
 * @returns Totals, movements and pagination.
 * @example
 * ```ts
 * const detail = useReportDetail({ kind: 'category', key: id, label: 'Alquiler' }, { nature: 'EXPENSE', year: 2026, currency: 'PEN' });
 * ```
 */
export function useReportDetail(target: ReportDetailTarget | null, scope: ReportDetailScope): ReportDetailState {
  const { nature, year, month, currency } = scope;
  const rowFilter = target ? (target.kind === 'category' ? { categoryId: target.key } : { merchant: target.key }) : {};
  const identity = JSON.stringify([target, nature, year, month, currency]);
  const totals = useResource(target ? (signal) => transactionsService.getReportDetail({ nature, year, month, currency, ...rowFilter }, signal) : null, [identity]);
  const names = useResource(
    target
      ? async (signal) => {
          const [categories, accounts, cards] = await Promise.all([transactionsService.listCategories(nature, signal), accountsService.list(signal), cardsService.list(signal)]);
          const instruments: Record<string, string> = {};
          accounts.forEach((account) => (instruments[account.id] = account.alias));
          cards.forEach((card) => (instruments[card.id] = card.name));
          return { categories: Object.fromEntries(categories.map((category) => [category.id, category.name])), instruments };
        }
      : null,
    [target !== null, nature],
  );
  const { from, to } = periodRange(month ? `${year}-${String(month).padStart(2, '0')}` : String(year));
  const list = useInfiniteList(
    target ? (page, signal) => transactionsService.list({ from, to, currency, nature, ...rowFilter, status: 'ACTIVE', page, size: PAGE_SIZE }, signal) : null,
    identity,
  );
  const rows = list.items.map((item): ReportDetailRow => {
    // Filtering by category, the portion of that category is the amount (C3); a movement matched through a non-principal part is still titled by the filtered category.
    const category = (target?.kind === 'category' ? names.data?.categories[target.key] ?? target.label : names.data?.categories[item.categoryId] ?? target?.label) ?? 'Movimiento';
    const portion = target?.kind === 'category' && item.categoryAmount != null && item.categoryAmount !== item.amount ? item.categoryAmount : null;
    const instrument = item.instrumentId ? names.data?.instruments[item.instrumentId] : undefined;
    return {
      id: item.id, title: category, icon: categoryIcon(category), amount: portion ?? item.amount, currency: item.currency, isIncome: item.nature === 'INCOME', isSplit: portion !== null,
      detail: [item.merchant ?? item.description, instrument, formatShortDate(item.economicDate), portion !== null ? `Parte de ${formatMoney(item.amount, item.currency)}` : null].filter(Boolean).join(' · '),
    };
  });
  return {
    detail: target && totals.data && !totals.error ? totals.data : null,
    isLoading: totals.isLoading, hasError: totals.error !== null, retry: totals.refetch,
    rows, hasMore: list.hasMore && target !== null, isLoadingMore: list.isLoadingMore, hasRowsError: list.error !== null, loadMore: list.loadMore,
  };
}
