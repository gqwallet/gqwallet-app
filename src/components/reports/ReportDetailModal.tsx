/**
 * Dialog with the totals, monthly trend and movements of one category or merchant of a report (16.3, 16.4).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Badge, BarChart, Button, Callout, ListRow, Modal, Spinner, StatCard } from '@/components/ui';
import type { Currency } from '@/types/api';
import type { ReportDetail } from '@/types/transaction';
import { currencySymbol, formatAmount, formatMoney, formatPercent, formatSignedMoney, MONTHS_LONG } from '@/utils/format';

/** Movement row of {@link ReportDetailModal}. */
export interface ReportDetailRowView {
  /** Movement identifier. */
  id: string;
  /** Category name. */
  title: string;
  /** Merchant, payment means and date. */
  detail: string;
  /** Leading icon ligature. */
  icon: string;
  /** Positive amount. */
  amount: number;
  /** Currency. */
  currency: Currency;
  /** Whether it is an income. */
  isIncome: boolean;
  /** Whether `amount` is the portion of a split expense. */
  isSplit?: boolean;
}

/** Props of {@link ReportDetailModal}. */
export interface ReportDetailModalProps {
  /** Whether the dialog is open. */
  isOpen: boolean;
  /** Category or merchant name. */
  title: string;
  /** Kind and period, e.g. `Categoría · Gastos de 2026 en soles`. */
  description: string;
  /** Currency of the report. */
  currency: Currency;
  /** Noun after the share, `gasto` or `ingreso`. */
  shareNoun: 'gasto' | 'ingreso';
  /** Leading icon of the header. */
  icon?: string;
  /** Totals and trend, `null` until loaded. */
  detail: ReportDetail | null;
  /** Whether the totals are loading. */
  isLoading: boolean;
  /** Whether the totals failed. */
  hasError: boolean;
  /** Repeats the totals request. */
  onRetry: () => void;
  /** Movements loaded so far. */
  rows: ReportDetailRowView[];
  /** Whether another page of movements exists. */
  hasMoreRows: boolean;
  /** Whether a later page is loading. */
  isLoadingMore: boolean;
  /** Whether loading movements failed. */
  hasRowsError: boolean;
  /** Loads the next page, or retries a failed one. */
  onLoadMore: () => void;
  /** Called with the id of a chosen movement. */
  onSelectRow: (id: string) => void;
  /** Opens Movimientos with the same filters. */
  onOpenMovements: () => void;
  /** Called to close. */
  onClose: () => void;
}

/**
 * Renders the detail as a bottom sheet on small screens and a centered panel on large ones.
 *
 * @example
 * ```tsx
 * <ReportDetailModal isOpen title="Alquiler" description="Categoría · Gastos de 2026 en soles" currency="PEN" shareNoun="gasto" detail={detail} isLoading={false} hasError={false} onRetry={retry} rows={rows} hasMoreRows={false} isLoadingMore={false} hasRowsError={false} onLoadMore={more} onSelectRow={open} onOpenMovements={go} onClose={close} />
 * ```
 */
/** Short amount for crowded charts: 1,485.22 becomes 1.5k and 378.40 becomes 378. */
export function shortAmount(value: number): string {
  return Math.abs(value) >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(Math.round(value));
}

export function ReportDetailModal({
  isOpen, title, description, currency, shareNoun, icon = 'category', detail, isLoading, hasError, onRetry, rows, hasMoreRows, isLoadingMore, hasRowsError, onLoadMore, onSelectRow, onOpenMovements, onClose,
}: ReportDetailModalProps) {
  const bars = (detail?.monthly ?? []).map((slice) => ({
    label: MONTHS_LONG[Number(slice.label.slice(5, 7)) - 1]?.slice(0, 3) ?? slice.label,
    value: slice.amount,
    valueLabel: (detail?.monthly.length ?? 0) > 6 ? shortAmount(slice.amount) : formatAmount(slice.amount),
    tone: shareNoun === 'gasto' ? ('primary' as const) : ('success' as const),
  }));
  return (
    <Modal
      isOpen={isOpen}
      isInlineForm
      icon={icon}
      title={title}
      description={description}
      onClose={onClose}
      footer={
        <>
          <Button label="Cerrar" variant="secondary" className="flex-1 lg:flex-none" onClick={onClose} />
          <Button label="Ver en Movimientos" className="flex-1 lg:flex-none" onClick={onOpenMovements} />
        </>
      }
    >
      {isLoading && !detail && !hasError && <Spinner />}
      {hasError && <Callout tone="danger" title="No pudimos cargar el detalle" text="Revisa tu conexión e inténtalo otra vez." action={<Button label="Reintentar" variant="secondary" onClick={onRetry} />} />}
      {detail && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <StatCard size="report" icon="account_balance_wallet" label="Total" value={formatMoney(detail.total, currency)} detail={`${formatPercent(detail.share)} del ${shareNoun}`} tone="neutral" />
            <StatCard size="report" icon="receipt_long" label="Movimientos" value={String(detail.transactions)} detail={`Promedio ${formatMoney(detail.average, currency)}`} tone="neutral" />
          </div>
          <div className="shrink-0" data-testid="report-detail-trend"><BarChart isCompact caption={`Por mes (${currencySymbol(currency)})`} label="Por mes" data={bars} /></div>
          <h3 className="text-subtitle">Movimientos · {detail.transactions}</h3>
        </>
      )}
      {detail && rows.length === 0 && !hasRowsError && !isLoadingMore && <p className="text-body text-content-secondary">Sin movimientos en este periodo.</p>}
      {rows.length > 0 && (
        <div className="flex flex-col">
          {rows.map((row) => (
            <ListRow
              key={row.id}
              icon={row.icon}
              title={row.title}
              detail={row.detail}
              badge={row.isSplit ? <Badge label="Dividido" /> : undefined}
              amount={formatSignedMoney(row.amount, row.currency, row.isIncome)}
              amountTone={row.isIncome ? 'income' : 'expense'}
              meta={row.currency}
              onClick={() => onSelectRow(row.id)}
            />
          ))}
        </div>
      )}
      {hasRowsError && (
        <div className="flex flex-col items-start gap-2">
          <p className="text-body text-content-secondary">No pudimos cargar los movimientos.</p>
          <Button label="Reintentar" variant="secondary" onClick={onLoadMore} />
        </div>
      )}
      {!hasRowsError && rows.length > 0 && hasMoreRows && <Button label="Cargar más" variant="secondary" isLoading={isLoadingMore} onClick={onLoadMore} />}
    </Modal>
  );
}
