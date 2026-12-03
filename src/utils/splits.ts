/**
 * Pure arithmetic of the expense split editor (S2, S3): soles or percentage parts that must sum the total.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { hasTwoDecimalsAtMost, parseAmount } from '@/utils/parse';

/** Minimum number of parts of a split expense. */
export const MIN_SPLIT_PARTS = 2;
/** Maximum number of parts of a split expense. */
export const MAX_SPLIT_PARTS = 5;

/** Unit the user types in: soles or percentage. */
export type SplitMode = 'AMOUNT' | 'PERCENT';

/** One editable part. `value` is the typed text; the last part is auto-completed until `edited`. */
export interface SplitRow {
  /** Chosen category, empty when none. */
  categoryId: string;
  /** Typed amount or percentage. */
  value: string;
  /** Whether the user fixed this value (the last part otherwise takes the remainder). */
  edited: boolean;
}

/** Result of {@link computeSplit}. */
export interface SplitComputed {
  /** Text shown in every field, with the remainder filled in on the last part. */
  values: string[];
  /** Part in soles, `null` when the part is empty, not positive or has more than two decimals. */
  amounts: (number | null)[];
  /** Sum of the parts in soles. */
  allocated: number;
  /** Total minus allocated, in soles: positive means missing, negative means excess. */
  difference: number;
  /** Sum of the percentages (percentage mode). */
  percent: number;
  /** Whether every part is valid and the parts add up to the total exactly. */
  isExact: boolean;
}

const cents = (value: number): number => Math.round(value * 100);
const trim = (value: number): string => String(Number(value.toFixed(4)));

function parsePositive(text: string, isPercent: boolean): number | null {
  const parsed = parseAmount(text);
  if (parsed === null || parsed <= 0) return null;
  if (!isPercent && !hasTwoDecimalsAtMost(parsed)) return null;
  return parsed;
}

/**
 * Resolves the typed parts into soles. Percentages are converted to soles and the cent remainder goes to the last part.
 *
 * @param rows - Parts as typed.
 * @param mode - Unit of the typed values.
 * @param total - Expense amount, `null` while invalid.
 * @returns Displayed values, parts in soles and the balance against the total.
 * @example
 * ```ts
 * computeSplit([{ categoryId: 'a', value: '70', edited: true }, { categoryId: 'b', value: '', edited: false }], 'AMOUNT', 100).values; // ['70', '30.00']
 * ```
 */
export function computeSplit(rows: SplitRow[], mode: SplitMode, total: number | null): SplitComputed {
  const isPercent = mode === 'PERCENT';
  const totalCents = total === null ? 0 : cents(total);
  const last = rows.length - 1;
  const typed = rows.map((row, index) => (index === last && !row.edited ? null : parsePositive(row.value, isPercent)));
  const others = typed.slice(0, last).reduce<number>((sum, part) => sum + (part ?? 0), 0);
  const values = rows.map((row, index) => {
    if (index !== last || row.edited) return row.value;
    const remainder = isPercent ? 100 - others : (totalCents - cents(others)) / 100;
    return remainder > 0.00001 && (isPercent || totalCents > 0) ? (isPercent ? trim(remainder) : remainder.toFixed(2)) : '';
  });
  const portion = (pct: number): number => Math.round((pct * totalCents) / 100);
  const parts = values.map((value) => parsePositive(value, isPercent));
  const percent = isPercent ? parts.reduce<number>((sum, part) => sum + (part ?? 0), 0) : 0;
  const amounts = parts.map((part, index): number | null => {
    if (part === null) return null;
    if (!isPercent) return part;
    if (index === last && Math.round(percent * 10000) === 1000000) {
      const before = parts.slice(0, last).reduce<number>((sum, item) => sum + portion(item ?? 0), 0);
      return (totalCents - before) / 100;
    }
    return portion(part) / 100;
  });
  const allocatedCents = amounts.reduce<number>((sum, part) => sum + (part === null ? 0 : cents(part)), 0);
  return {
    values,
    amounts,
    allocated: allocatedCents / 100,
    difference: (totalCents - allocatedCents) / 100,
    percent,
    isExact: totalCents > 0 && amounts.every((part) => part !== null && part > 0) && allocatedCents === totalCents,
  };
}

/**
 * Converts the typed values when the user switches between soles and percentage.
 *
 * @param rows - Parts as typed in the current mode.
 * @param from - Current mode.
 * @param to - New mode.
 * @param total - Expense amount, `null` while invalid.
 * @returns Parts expressed in the new mode.
 * @example
 * ```ts
 * convertSplit(rows, 'AMOUNT', 'PERCENT', 100);
 * ```
 */
export function convertSplit(rows: SplitRow[], from: SplitMode, to: SplitMode, total: number | null): SplitRow[] {
  if (from === to || total === null || total <= 0) return rows;
  const computed = computeSplit(rows, from, total);
  return rows.map((row, index) => {
    const amount = computed.amounts[index];
    if (amount === null) return { ...row, value: '' };
    return { ...row, value: to === 'PERCENT' ? trim((amount / total) * 100) : amount.toFixed(2) };
  });
}
