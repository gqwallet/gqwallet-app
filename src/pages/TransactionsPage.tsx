/**
 * Movement history (06, 06.1, 06.2, 06.3, 07.4, 08.2).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { PageHeader } from '@/components/layout';
import { HistoryFilterModal, HistoryList, HistoryTotals, type HistoryFilterValues } from '@/components/transactions';
import { Button, Card, Chip, EmptyState, Spinner, TextField, InfiniteScrollSentinel } from '@/components/ui';
import { useCategories } from '@/hooks/useCategories';
import { useInstruments } from '@/hooks/useInstruments';
import { useTransactionHistory } from '@/hooks/useTransactionHistory';
import { PATHS, withId } from '@/navigation/paths';
import type { TransactionFilter, TransactionNature } from '@/types/transaction';
import { formatMonth, monthOf, monthRange, todayIso } from '@/utils/format';


function defaults(): HistoryFilterValues {
  const month = monthOf(todayIso());
  const { from, to } = monthRange(month);
  return { from, to, month, currency: '', categoryId: '', instrumentId: '', text: '', nature: 'ALL', essentiality: 'ALL', status: 'ALL' };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Reads the filters a link can carry (`from`, `to`, `currency`, `nature`, `categoryId`, `merchant`); invalid values are ignored. */
function fromParams(params: URLSearchParams): { values: HistoryFilterValues; merchant: string } {
  const base = defaults();
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const range = ISO_DATE.test(from) && ISO_DATE.test(to) && from <= to ? { from, to } : null;
  const month = range ? monthOf(range.from) : '';
  const isWholeMonth = range !== null && monthRange(month).from === range.from && monthRange(month).to === range.to;
  const currency = params.get('currency');
  const nature = params.get('nature');
  return {
    values: {
      ...base,
      ...(range ? { from: range.from, to: range.to, month: isWholeMonth ? month : '' } : {}),
      currency: currency === 'PEN' || currency === 'USD' ? currency : '',
      nature: nature === 'INCOME' || nature === 'EXPENSE' ? (nature as TransactionNature) : 'ALL',
      categoryId: params.get('categoryId') ?? '',
    },
    merchant: params.get('merchant')?.trim() ?? '',
  };
}

function toFilter(values: HistoryFilterValues, merchant = ''): TransactionFilter {
  const range = values.month ? monthRange(values.month) : { from: values.from, to: values.to };
  return {
    from: range.from || undefined,
    to: range.to || undefined,
    currency: values.currency || undefined,
    categoryId: values.categoryId || undefined,
    instrumentId: values.instrumentId || undefined,
    text: values.text.trim() || undefined,
    merchant: merchant || undefined,
    nature: values.nature === 'ALL' ? undefined : values.nature,
    essentiality: values.essentiality === 'ALL' ? undefined : values.essentiality,
    status: values.status === 'ALL' ? undefined : values.status,
  };
}

/**
 * Shows the filtered history from {@link useTransactionHistory}.
 *
 * @example
 * ```tsx
 * <Route path="/movimientos" element={<TransactionsPage />} />
 * ```
 */
export function TransactionsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = useMemo(() => defaults(), []);
  const [linked] = useState(() => fromParams(searchParams));
  const [filters, setFilters] = useState<HistoryFilterValues>(linked.values);
  const [merchant, setMerchant] = useState(linked.merchant);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const monthLabel = filters.month && filters.currency ? formatMonth(filters.month).toLowerCase() : null;
  const expense = useCategories('EXPENSE');
  const income = useCategories('INCOME');
  const filteredCategory = filters.categoryId ? [...expense.categories, ...income.categories].find((category) => category.id === filters.categoryId)?.name ?? null : null;
  const { data, isLoading, error, refetch, hasMore, isLoadingMore, loadMore } = useTransactionHistory(toFilter(filters, merchant), monthLabel, filteredCategory);
  const { instruments } = useInstruments();

  const isFiltered = JSON.stringify(filters) !== JSON.stringify(initial) || merchant !== '';
  const periodText = filters.month ? formatMonth(filters.month, true) : `${filters.from} – ${filters.to}`;
  const subtitle = isFiltered
    ? `Mostrando ${filters.status === 'VOIDED' ? 'movimientos anulados' : 'movimientos'}${filters.currency ? ` en ${filters.currency}` : ''} ${filters.month ? `de ${periodText.toLowerCase()}` : `entre ${periodText}`}${merchant ? ` en el comercio «${merchant}»` : ''}${filters.text ? ` que contienen «${filters.text}»` : ''}.`
    : undefined;
  const apply = (next: HistoryFilterValues) => {
    setFilters(next);
    setIsFilterOpen(false);
    forgetLink();
  };
  /** Drops the link params once the user changes the filters, so a reload does not bring them back. */
  const forgetLink = () => { if (searchParams.size > 0) setSearchParams({}, { replace: true }); };
  const clear = () => { setMerchant(''); forgetLink(); apply(initial); };
  const removeMerchant = () => { setMerchant(''); forgetLink(); };
  const isEmpty = data !== null && data.days.length === 0;

  return (
    <>
      <PageHeader informationTopic="Movimientos"
        title="Movimientos"
        subtitle={subtitle}
        actions={[
          <Button key="transfer" label="Nueva transferencia" icon="swap_horiz" variant="secondary" onClick={() => navigate(PATHS.newTransfer)} />,
          <Button key="new" label="Nuevo movimiento" icon="add" onClick={() => navigate(PATHS.newTransaction)} />,
        ]}
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 [scrollbar-width:none]">
          {merchant && <Chip label={`Comercio: ${merchant}`} icon="close" ariaLabel={`Quitar filtro de comercio ${merchant}`} isSelected={false} onClick={removeMerchant} />}
          <Chip label={`Mes: ${filters.month ? formatMonth(filters.month, true) : 'Rango'}`} isSelected onClick={() => setIsFilterOpen(true)} />
          <Chip label={`Moneda: ${filters.currency || 'Todas'}`} isSelected onClick={() => setIsFilterOpen(true)} />
          <Chip label="Más filtros" icon="tune" onClick={() => setIsFilterOpen(true)} />
          {isFiltered && <Chip label="Limpiar filtros" icon="close" onClick={clear} />}
        </div>
        {isFiltered && (
          <TextField
            label="Buscar en descripción o comercio"
            placeholder="Buscar…"
            trailingIcon="search"
            value={filters.text}
            onChange={(text) => setFilters((current) => ({ ...current, text }))}
            className="lg:ml-auto lg:w-80 [&>label]:sr-only"
          />
        )}
      </div>
      {data && !isEmpty && <HistoryTotals totals={data.totals} />}
      <Card className="lg:pt-6">
        {isLoading && !data && <Spinner />}
        {error && <EmptyState icon="error" title="No pudimos cargar tus movimientos" action={<Button label="Reintentar" onClick={refetch} />} />}
        {isEmpty &&
          (isFiltered ? (
            <EmptyState
              icon="search_off"
              title="No hay movimientos con estos filtros"
              text="Prueba con otro mes, moneda o texto, o limpia los filtros para ver todo tu historial."
              action={<Button label="Limpiar filtros" variant="secondary" onClick={clear} />}
            />
          ) : (
            <EmptyState
              title="Aún no tienes movimientos"
              text="Registra tu primer ingreso o gasto para empezar tu historial."
              action={<Button label="Registrar movimiento" icon="add" onClick={() => navigate(PATHS.newTransaction)} />}
            />
          ))}
        {data && !isEmpty && (
          <>
            <HistoryList days={data.days} onSelect={(item) => item.type === 'transaction' && navigate(withId(PATHS.transaction, item.id))} />
            <InfiniteScrollSentinel hasMore={hasMore} isLoadingMore={isLoadingMore} loadMore={loadMore} error={Boolean(error)} />
          </>
        )}
      </Card>
      <HistoryFilterModal
        isOpen={isFilterOpen}
        value={filters}
        defaults={initial}
        categories={[...expense.categories, ...income.categories].map((category) => ({ value: category.id, label: category.name }))}
        instruments={[
          ...instruments.accounts.map((account) => ({ value: account.id, label: `${account.alias} · ${account.currency}` })),
          ...instruments.cards.map((card) => ({ value: card.id, label: `${card.name} · ${card.currency}` })),
        ]}
        onApply={apply}
        onClose={() => setIsFilterOpen(false)}
      />
    </>
  );
}
