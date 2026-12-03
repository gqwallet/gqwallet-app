/**
 * Budget by month and currency (13 to 13.5, FR-033, FR-034).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useState } from 'react';
import { BudgetStateBadge, CopyLimitsModal, LimitModal } from '@/components/budget';
import { PageHeader } from '@/components/layout';
import { Button, Card, ChipGroup, DataTable, EmptyState, MonthChip, Spinner, StatCard, ProgressBar, UsageSummary } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useBudget } from '@/hooks/useBudget';
import { useCopyPreview } from '@/hooks/useCopyPreview';
import type { Currency } from '@/types/api';
import type { BudgetLine } from '@/types/budget';
import { cn } from '@/utils/cn';
import { clampMonth } from '@/utils/dateLimits';
import { formatAmount, formatMoney, formatMonth, formatPercent, monthOf, shiftMonth, todayIso } from '@/utils/format';
import { CURRENCY_OPTIONS } from '@/utils/options';

const TOTAL_ID = 'total';

function amount(value: number | null): string {
  if (value === null) return '—';
  return value < 0 ? `(${formatAmount(Math.abs(value))})` : formatAmount(value);
}

/**
 * Shows the budget table from {@link useBudget} and lets the user define and copy limits.
 *
 * @example
 * ```tsx
 * <Route path="/presupuesto" element={<BudgetPage />} />
 * ```
 */
export function BudgetPage() {
  const { profile } = useAuth();
  const { notify } = useToast();
  const current = monthOf(todayIso());
  const [period, setPeriod] = useState(clampMonth(current));
  const [currency, setCurrency] = useState<Currency>(profile?.preferredCurrency ?? 'PEN');
  const { data, isLoading, error, saveLimit, copyFrom, copyError, resetCopyError, isSaving } = useBudget(period, currency);
  const [limitCategory, setLimitCategory] = useState<string | null>(null);
  const [isCopyOpen, setIsCopyOpen] = useState(false);
  const defaultSource = clampMonth(shiftMonth(period, -1));
  const [copySource, setCopySource] = useState(defaultSource);
  const monthName = formatMonth(period).toLowerCase();
  const currencyLabel = CURRENCY_OPTIONS.find((option) => option.value === currency)?.label ?? currency;
  const money = (value: number) => formatMoney(value, currency);
  const status = data?.status;
  const withLimit = status?.lines.filter((line) => line.limit !== null).length ?? 0;
  const usage = status?.totalUsage ?? 0;
  const unbudgeted = status?.lines.filter((line) => line.limit === null && line.consumption > 0).length ?? 0;
  const totalRow: BudgetLine | undefined = status
    ? { categoryId: TOTAL_ID, categoryName: `Total ${monthName}`, limit: status.totalLimit, consumption: status.totalConsumption, balance: null, usage: null, state: 'NORMAL' }
    : undefined;

  const isEmptyMonth = status !== undefined && withLimit === 0;
  const canShortcut = defaultSource !== period;
  const preview = useCopyPreview(isCopyOpen ? copySource : isEmptyMonth && canShortcut ? defaultSource : null, period, currency);
  const sourceName = (value: string, withYear = false) => formatMonth(value, withYear).toLowerCase();

  /** Opens the copy dialog with the month before the target; the source never keeps an earlier choice. */
  const openCopy = () => {
    setCopySource(defaultSource);
    resetCopyError();
    setIsCopyOpen(true);
  };
  const changeSource = (value: string) => {
    resetCopyError();
    setCopySource(value);
  };
  const handleCopy = async () => {
    const result = await copyFrom(copySource);
    if (result) {
      notify({ title: `Se ${result.created === 1 ? 'creó 1 límite' : `crearon ${result.created} límites`} desde ${sourceName(copySource)}`, detail: `${currencyLabel} · ${formatMonth(period, true).toLowerCase()}. Los que ya existían no cambiaron.` });
      setIsCopyOpen(false);
    }
  };

  return (
    <>
      <PageHeader informationTopic="Presupuesto"
        title="Presupuesto"
        subtitle={`Límites por categoría para ${formatMonth(period, true).toLowerCase()} en ${currency === 'PEN' ? 'soles' : 'dólares'}.`}
        actions={[
          <Button key="copy" label="Copiar límites" icon="content_copy" variant="secondary" onClick={openCopy} />,
          <Button key="define" label="Definir límite" icon="add" onClick={() => setLimitCategory('')} />,
        ]}
      />
      <div className="mb-4 flex gap-2 overflow-x-auto lg:mb-6 [scrollbar-width:none]">
        <MonthChip title="Elige el mes" value={period} onChange={setPeriod} />
        <ChipGroup label="Moneda" options={CURRENCY_OPTIONS} value={currency} onChange={setCurrency} />
      </div>
      {isLoading && !data && <Spinner />}
      {error && <EmptyState icon="error" title="No pudimos cargar el presupuesto" />}
      {status && totalRow && <>
            <div className="mb-4 grid grid-cols-2 items-stretch gap-3 lg:mb-6 lg:grid-cols-4">
              <StatCard size="flow" icon="data_usage" informationTopic="Límite total" label="Límite total" value={money(status.totalLimit)} detail={isEmptyMonth ? 'Sin límites aún' : `${withLimit} categorías con límite`} tone="neutral" />
              <StatCard size="flow" icon="task_alt" informationTopic="Gastado con presupuesto" label="Gastado con presupuesto" value={money(status.budgetedConsumption)} detail={isEmptyMonth ? 'Sin límites aún' : `Uso ${formatPercent(usage)}`} tone={usage > 100 ? 'danger' : 'success'} />
              <StatCard size="flow" icon="report" informationTopic="Gastado sin presupuesto" label="Gastado sin presupuesto" value={money(status.unbudgetedConsumption)} detail={isEmptyMonth && status.totalConsumption === 0 ? 'Sin límites aún' : <>{unbudgeted} {unbudgeted === 1 ? 'categoría' : 'categorías'}<span className="hidden lg:inline"> sin límite</span></>} tone="warning" />
              <StatCard size="flow" icon="shopping_cart" iconTone="violet" informationTopic="Total gastado" label="Total gastado" value={money(status.totalConsumption)} detail={isEmptyMonth && status.totalConsumption === 0 ? 'Sin límites aún' : <>Incluye pagos fijos<span className="hidden lg:inline"> con categoría</span></>} tone="neutral" />
            </div>
            {!isEmptyMonth && <Card title={`Uso del presupuesto de ${monthName}`} className="mb-4 lg:mb-6">
              <UsageSummary title="Con presupuesto" usage={status.totalUsage}
                detail={`${money(status.budgetedConsumption)} de ${money(status.totalLimit)} · ${formatPercent(usage)}`}
                breakdown={[
                  { label: 'Sin presupuesto', value: `${money(status.unbudgetedConsumption)} · ${unbudgeted} ${unbudgeted === 1 ? 'categoría' : 'categorías'}` },
                  { label: 'Total gastado', value: money(status.totalConsumption) },
                ]} />
            </Card>}
            {isEmptyMonth && (
              <Card className="mb-4 lg:mb-6">
                <EmptyState
                  icon="account_balance_wallet"
                  title={`${formatMonth(period)} aún no tiene límites`}
                  text={canShortcut
                    ? (preview.counts && preview.counts.source > 0 ? `Copia en un paso los ${preview.counts.source} límites de ${sourceName(defaultSource)} y ajústalos después si hace falta.` : `Define tu primer límite o copia los de ${sourceName(defaultSource)} si ya los tenías.`)
                    : 'Define tu primer límite para empezar a controlar tus gastos.'}
                  action={canShortcut ? <Button label={`Copiar desde ${sourceName(defaultSource)}`} icon="add" onClick={openCopy} /> : <Button label="Definir límite" icon="add" onClick={() => setLimitCategory('')} />}
                />
              </Card>
            )}
            {(!isEmptyMonth || status.lines.length > 0) && <Card title="Por categoría" className="mb-4">
              <DataTable
                showScrollHint
                mobileScrollHintOnly
                caption={`Presupuesto de ${monthName}`}
                isWide
                rows={[
                  { categoryId: 'group-budgeted', categoryName: 'Con presupuesto', limit: null, consumption: null, balance: null, usage: null, state: 'NORMAL' },
                  ...status.lines.filter((line) => line.limit !== null),
                  { categoryId: 'subtotal-budgeted', categoryName: 'Subtotal con presupuesto', limit: status.totalLimit, consumption: status.budgetedConsumption, balance: null, usage: status.totalUsage, state: 'NORMAL' },
                  { categoryId: 'group-unbudgeted', categoryName: 'Sin presupuesto', limit: null, consumption: null, balance: null, usage: null, state: 'NO_BUDGET' },
                  ...status.lines.filter((line) => line.limit === null),
                  { categoryId: 'subtotal-unbudgeted', categoryName: 'Subtotal sin presupuesto', limit: null, consumption: status.unbudgetedConsumption, balance: null, usage: null, state: 'NO_BUDGET' },
                ] as Array<Omit<BudgetLine, 'consumption'> & { consumption: number | null }>}
                rowClassName={(line) => line.categoryId.startsWith('group-') ? 'text-overline uppercase text-content-secondary' : line.categoryId.startsWith('subtotal-') ? 'bg-surface-container text-subtitle' : undefined}
                rowKey={(line) => line.categoryId}
                footer={totalRow}
                onRowClick={(line) => { if (status.lines.some((item) => item.categoryId === line.categoryId)) setLimitCategory(line.categoryId); }}
                columns={[
                  {
                    key: 'category',
                    header: 'Categoría',
                    render: (line) => line.categoryName,
                  },
                  { key: 'limit', header: 'Límite', isNumeric: true, render: (line) => line.categoryId.startsWith('group-') ? null : amount(line.limit) },
                  { key: 'consumption', header: 'Consumo', isNumeric: true, render: (line) => line.categoryId.startsWith('group-') ? null : amount(line.consumption) },
                  { key: 'balance', header: 'Saldo', isNumeric: true, render: (line) => line.categoryId.startsWith('group-') ? null : <span className={cn(line.balance !== null && line.balance < 0 && 'text-danger')}>{amount(line.balance)}</span> },
                  {
                    key: 'usage',
                    header: 'Uso',
                    isNumeric: true,
                    // Wider than other amounts: the bar and a fixed-width percentage keep clear of the balance.
                    widthClassName: 'min-w-42',
                    render: (line) => line.categoryId.startsWith('group-') ? null : (
                      <span className="flex items-center justify-end gap-3">
                        {line.usage !== null && status.lines.some((item) => item.categoryId === line.categoryId) && (
                          <ProgressBar size="compact" value={line.usage} tone={line.state === 'EXCEEDED' ? 'danger' : line.state === 'ATTENTION' || line.state === 'REACHED' ? 'warning' : 'success'} label={`Uso de ${line.categoryName}`} />
                        )}
                        <span className="w-14 tabular-nums">{line.usage === null ? '—' : formatPercent(line.usage)}</span>
                      </span>
                    ),
                  },
                  { key: 'state', header: 'Estado', isNumeric: true, render: (line) => (!status.lines.some((item) => item.categoryId === line.categoryId) ? null : <BudgetStateBadge state={line.state} />) },
                ]}
              />
            </Card>}
          </>}
      {data && (
        <LimitModal
          isOpen={limitCategory !== null}
          categories={data.categories.map((category) => ({ value: category.id, label: category.name }))}
          categoryId={limitCategory ?? ''}
          limits={Object.fromEntries(Object.values(data.limits).map((budget) => [budget.categoryId, budget.limit]))}
          monthLabel={formatMonth(period, true)}
          currencyLabel={currencyLabel}
          currency={currency}
          isSaving={isSaving}
          onSave={async (categoryId, limit) => {
            const saved = await saveLimit(categoryId, limit);
            if (saved) notify({ title: 'Límite guardado', detail: `${data.categories.find((category) => category.id === categoryId)?.name ?? ''} · ${money(limit)} para ${monthName}.` });
            return saved;
          }}
          onClose={() => setLimitCategory(null)}
        />
      )}
      <CopyLimitsModal
        isOpen={isCopyOpen}
        source={copySource}
        targetPeriod={period}
        targetLabel={formatMonth(period, true)}
        currencyLabel={currencyLabel}
        monthName={sourceName}
        counts={preview.counts}
        isPreviewLoading={preview.isLoading}
        hasPreviewError={preview.error !== null}
        onRetry={preview.retry}
        copyError={copyError}
        isSaving={isSaving}
        onSourceChange={changeSource}
        onCopy={handleCopy}
        onClose={() => setIsCopyOpen(false)}
      />
    </>
  );
}
