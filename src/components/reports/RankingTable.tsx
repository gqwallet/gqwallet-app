/**
 * Top-ten table of a report (categories or merchants), optionally opening each row's detail.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Card, DataTable, ProgressBar } from '@/components/ui';
import type { ReportSlice } from '@/types/transaction';
import { formatAmount, formatPercent } from '@/utils/format';

/** Props of {@link RankingTable}. */
export interface RankingTableProps {
  /** Card title. */
  title: string;
  /** Header of the first column. */
  labelHeader: string;
  /** Header of the amount column. */
  amountHeader: string;
  /** Slices, ordered by amount. */
  slices: ReportSlice[];
  /** Called with a slice that has a `key`; those rows become buttons. */
  onSelect?: (slice: ReportSlice) => void;
}

/**
 * Renders up to ten rows with amount and share; rows with a key open their movements.
 *
 * @example
 * ```tsx
 * <RankingTable title={title} labelHeader={labelHeader} amountHeader={amountHeader} slices={report.topCategories} onSelect={openDetail} />
 * ```
 */
export function RankingTable({ title, labelHeader, amountHeader, slices, onSelect }: RankingTableProps) {
  const isSelectable = (slice: ReportSlice) => Boolean(onSelect && slice.key);
  const hint = onSelect ? (
    <>
      <span className="lg:hidden">Toca una fila para ver sus movimientos. Desliza para ver todas las columnas.</span>
      <span className="hidden lg:inline">Haz clic en una fila para ver sus movimientos.</span>
    </>
  ) : undefined;
  return (
    <Card title={title}>
      {slices.length === 0 ? (
        <p className="text-body text-content-secondary">Sin datos en este periodo.</p>
      ) : (
        <DataTable
          layout="ranking"
          showScrollHint
          scrollHint={hint}
          caption={title}
          rows={slices.slice(0, 10)}
          rowKey={(slice) => `${slice.key ?? ''}|${slice.label}`}
          onRowPointer={onSelect ? (slice) => { if (isSelectable(slice)) onSelect(slice); } : undefined}
          columns={[
            {
              key: 'label',
              header: labelHeader,
              render: (slice) => isSelectable(slice) ? (
                <button
                  type="button"
                  aria-label={`Ver movimientos de ${slice.label}`}
                  onClick={(event) => { event.stopPropagation(); onSelect?.(slice); }}
                  className="rounded-sm text-left [overflow-wrap:anywhere] hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {slice.label}
                </button>
              ) : slice.label,
            },
            { key: 'amount', header: amountHeader, isNumeric: true, render: (slice) => formatAmount(slice.amount) },
            { key: 'share', header: 'Participación', isNumeric: true, render: (slice) => <span className="flex items-center justify-end gap-3"><ProgressBar size="compact" label={`Participación de ${slice.label}`} value={slice.share} />{formatPercent(slice.share)}</span> },
          ]}
        />
      )}
    </Card>
  );
}
