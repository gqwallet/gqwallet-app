/**
 * Expense and income reports (16, 16.1, FR-040).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { PageHeader } from '@/components/layout';
import { RankingTable, ReportDetailModal, ShareList } from '@/components/reports';
import { BarChart, Button, Card, ChipGroup, EmptyState, MonthField, SelectField, Spinner, StatCard, type ProgressTone } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useReportDetail, type ReportDetailTarget } from '@/hooks/useReportDetail';
import { useReports, type ReportKind } from '@/hooks/useReports';
import { PATHS, withId } from '@/navigation/paths';
import type { Currency } from '@/types/api';
import type { ReportSlice } from '@/types/transaction';
import { elapsedDays, formatAmount, formatMoney, formatMonth, formatSignedPercent, MONTHS_LONG, periodRange, shiftMonth, todayIso } from '@/utils/format';
import { CURRENCY_OPTIONS, ESSENTIALITY_LABEL, INCOME_FREQUENCY_LABEL, INCOME_SOURCE_LABEL, INCOME_TYPE_LABEL, MOOD_LABEL } from '@/utils/options';

const ESSENTIAL_TONE: Record<string, ProgressTone> = { True: 'success', False: 'warning', UNKNOWN: 'caution' };
const MOOD_TONE: Record<string, ProgressTone> = {
  HAPPY: 'violet', CONTENT: 'violet', NEUTRAL: 'violet', SAD: 'violet', WORRIED: 'violet', ANXIOUS: 'violet', ANNOYED: 'violet', STRESSED: 'violet', UNKNOWN: 'neutral',
};

function lookup(map: Record<string, string>, fallback = 'Sin dato') {
  return (label: string) => map[label] ?? (label === 'UNKNOWN' ? fallback : label);
}

function monthBars(slices: ReportSlice[], tone: 'primary' | 'success') {
  return slices.map((slice) => ({ label: MONTHS_LONG[Number(slice.label.slice(5, 7)) - 1]?.slice(0, 3) ?? slice.label, value: slice.amount, valueLabel: formatAmount(slice.amount), tone }));
}

const TOP_SHARES = 4;

/** Top categories plus the remainder as one slice, using the shares the server returned. */
function categoryShares(slices: ReportSlice[], total: number): ReportSlice[] {
  const top = slices.slice(0, TOP_SHARES);
  const others = slices.length - top.length;
  if (others <= 0) return top;
  const share = Math.max(0, Math.round((100 - top.reduce((sum, slice) => sum + slice.share, 0)) * 10) / 10);
  const amount = Math.max(0, total - top.reduce((sum, slice) => sum + slice.amount, 0));
  return [...top, { label: others === 1 ? 'Otra categoría' : `Otras ${others} categorías`, amount, share, key: null }];
}

/**
 * Shows the report from {@link useReports} for the chosen kind, period and currency.
 *
 * @example
 * ```tsx
 * <Route path="/reportes" element={<ReportsPage />} />
 * ```
 */
export function ReportsPage() {
  const { profile } = useAuth();
  const { notify } = useToast();
  const today = todayIso();
  const year = Number(today.slice(0, 4));
  const [kind, setKind] = useState<ReportKind>('EXPENSE');
  const [period, setPeriod] = useState(String(year));
  const [currency, setCurrency] = useState<Currency>(profile?.preferredCurrency ?? 'PEN');
  const isMonth = period.includes('-');
  const reportPeriod = { year: Number(period.slice(0, 4)), month: isMonth ? Number(period.slice(5, 7)) : undefined, currency };
  const { expense, income, isLoading, error, exportCsv, isExporting } = useReports(kind, reportPeriod);
  const navigate = useNavigate();
  const [selected, setSelected] = useState<ReportDetailTarget | null>(null);
  const detail = useReportDetail(selected, { nature: kind, year: reportPeriod.year, month: reportPeriod.month, currency });
  const periodText = isMonth ? formatMonth(period, true).toLowerCase() : period;
  const money = (value: number) => formatMoney(value, currency);
  const report = kind === 'EXPENSE' ? expense : income;
  const count = expense?.transactions ?? income?.incomes ?? 0;

  const previousText = isMonth ? formatMonth(shiftMonth(period, -1), true).toLowerCase() : String(Number(period) - 1);
  const noun = kind === 'EXPENSE' ? 'gasto' : 'ingreso';
  const days = elapsedDays(periodRange(period), today);
  const hasTrend = report !== null && (report.variation !== undefined || report.dailyAverage !== undefined);

  const openDetail = (target: ReportDetailTarget['kind']) => (slice: ReportSlice) => { if (slice.key) setSelected({ kind: target, key: slice.key, label: slice.label }); };
  const openMovements = () => {
    if (!selected) return;
    const params = new URLSearchParams({ ...periodRange(period), currency, nature: kind });
    params.set(selected.kind === 'category' ? 'categoryId' : 'merchant', selected.key);
    navigate(`${PATHS.transactions}?${params.toString()}`);
  };

  const handleExport = async () => {
    if (await exportCsv()) notify({ title: 'Archivo descargado', detail: `Movimientos de ${periodText} en ${currency}.` });
    else notify({ title: 'No pudimos exportar', detail: 'Inténtalo de nuevo.', tone: 'danger' });
  };

  return (
    <>
      <PageHeader informationTopic="Reportes"
        title="Reportes"
        subtitle={`${kind === 'EXPENSE' ? 'Gastos' : 'Ingresos'} de ${periodText} en ${currency === 'PEN' ? 'soles' : 'dólares'}.`}
        actions={<Button label="Exportar CSV" icon="download" variant="secondary" isLoading={isExporting} onClick={handleExport} />}
      />
      <ChipGroup label="Tipo de reporte" options={[{ value: 'EXPENSE', label: 'Gastos' }, { value: 'INCOME', label: 'Ingresos' }]} value={kind} onChange={setKind} className="mb-4 lg:mb-6" />
      <div className="mb-4 grid grid-cols-2 gap-4 lg:mb-6">
        <MonthField label="Periodo" value={period} allowYear onChange={setPeriod} />
        <SelectField label="Moneda" value={currency} options={CURRENCY_OPTIONS} onChange={(value) => setCurrency(value as Currency)} />
      </div>
      {isLoading && !report && <Spinner />}
      {error && <EmptyState icon="error" title="No pudimos generar el reporte" />}
      {report && count === 0 && (
        <Card>
          <EmptyState icon="bar_chart" title={`Sin ${kind === 'EXPENSE' ? 'gastos' : 'ingresos'} en ${periodText}`} text="Cambia el periodo o la moneda, o registra movimientos para ver tu reporte." />
        </Card>
      )}
      {report && count > 0 && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:mb-6 lg:grid-cols-5 lg:pr-1">
            <StatCard size="report" informationTopic="Total del reporte" label={kind === 'EXPENSE' ? 'Gasto total' : 'Ingreso total'} value={money(report.total)} tone={kind === 'EXPENSE' ? 'danger' : 'success'} />
            <StatCard icon={kind === 'INCOME' ? 'trending_up' : undefined} iconTone={kind === 'INCOME' ? 'positive' : undefined} size="report" informationTopic="Promedio del reporte" label={kind === 'EXPENSE' ? 'Gasto promedio por transacción' : 'Ingreso promedio'} value={money(report.average)} tone="neutral" />
            <StatCard icon={kind === 'INCOME' ? 'trending_up' : undefined} iconTone={kind === 'INCOME' ? 'positive' : undefined} size="report" informationTopic="Máximo del reporte" label={kind === 'EXPENSE' ? 'Gasto máximo' : 'Ingreso máximo'} value={money(report.max)} tone="neutral" />
            <StatCard icon={kind === 'INCOME' ? 'trending_up' : undefined} iconTone={kind === 'INCOME' ? 'positive' : undefined} size="report" informationTopic="Mínimo del reporte" label={kind === 'EXPENSE' ? 'Gasto mínimo' : 'Ingreso mínimo'} value={money(report.min)} tone="neutral" />
            <StatCard icon={kind === 'INCOME' ? 'trending_up' : undefined} iconTone={kind === 'INCOME' ? 'positive' : undefined} size="report" informationTopic="Cantidad del reporte" label={kind === 'EXPENSE' ? 'Número de gastos' : 'Número de ingresos'} value={String(count)} tone="neutral" />
            {hasTrend && (
              <>
                <StatCard
                  icon={kind === 'INCOME' ? 'trending_up' : undefined} iconTone={kind === 'INCOME' ? 'positive' : undefined}
                  size="report" informationTopic="Variación del reporte" label={`Variación vs. ${previousText}`}
                  value={report.variation === null || report.variation === undefined ? '—' : formatSignedPercent(report.variation)}
                  detail={report.variation === null || report.variation === undefined ? `Sin ${kind === 'EXPENSE' ? 'gastos' : 'ingresos'} en ${previousText}` : `${money(report.previousTotal ?? 0)} en ${previousText}`}
                  tone="neutral"
                />
                <StatCard
                  icon={kind === 'INCOME' ? 'trending_up' : undefined} iconTone={kind === 'INCOME' ? 'positive' : undefined}
                  size="report" informationTopic="Promedio diario del reporte" label={`${kind === 'EXPENSE' ? 'Gasto' : 'Ingreso'} diario promedio`}
                  value={report.dailyAverage === null || report.dailyAverage === undefined ? '—' : money(report.dailyAverage)}
                  detail={report.dailyAverage === null || report.dailyAverage === undefined ? 'El periodo aún no empieza' : `Sobre ${days} ${days === 1 ? 'día' : 'días'}`}
                  tone="neutral"
                />
              </>
            )}
          </div>
          <Card title="Evolución mensual" className="mb-4 lg:mb-6">
            <p className="mb-4 text-caption text-content-muted">Suma de {kind === 'EXPENSE' ? 'gastos' : 'ingresos'} por mes.</p>
            <BarChart caption={`Suma mensual (${currency === 'PEN' ? 'S/' : 'US$'})`} label="Evolución mensual" data={monthBars(report.monthly, kind === 'EXPENSE' ? 'primary' : 'success')} />
          </Card>
          {expense && (
            <>
              {expense.topCategories.length > 0 && (
                <div className="mb-4 lg:mb-6">
                  <ShareList title="Participación por categoría" showDonut slices={categoryShares(expense.topCategories, expense.total)} />
                </div>
              )}
              <div className="mb-4 grid gap-4 lg:mb-6 lg:grid-cols-2 lg:gap-6">
                <RankingTable title="Top 10 categorías" labelHeader="Categoría" amountHeader="Gasto" slices={expense.topCategories} onSelect={openDetail('category')} />
                <RankingTable title="Top 10 comercios" labelHeader="Comercio" amountHeader="Gasto" slices={expense.topMerchants.map((slice) => slice.label === 'UNKNOWN' ? { ...slice, label: 'Sin comercio', key: null } : slice)} onSelect={openDetail('merchant')} />
              </div>
              <div className="grid items-start gap-4 lg:grid-cols-3 lg:gap-6 lg:pr-0.5">
                <ShareList title="Por medio de pago" showDonut slices={expense.byPaymentMethod} labelOf={(label) => label} toneOf={() => 'primary'} />
                <ShareList title="Esencial vs. no esencial" showDonut slices={expense.byEssentiality} labelOf={lookup({ True: 'Esencial', False: 'No esencial', UNKNOWN: ESSENTIALITY_LABEL.UNKNOWN })} toneOf={(label) => ESSENTIAL_TONE[label] ?? 'primary'} />
                <ShareList
                  title="Por estado de ánimo"
                  slices={expense.byMood}
                  labelOf={lookup(MOOD_LABEL)}
                  toneOf={(label) => MOOD_TONE[label] ?? 'primary'}
                  note="Cada porcentaje es la participación sobre el gasto total; suman 100 %."
                />
              </div>
            </>
          )}
          {income && (
            <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
              <RankingTable title="Por categoría" labelHeader="Categoría" amountHeader="Ingreso" slices={income.byCategory} onSelect={openDetail('category')} />
              <ShareList informationTopic="Tipo de ingreso en reportes" title="Por tipo" slices={income.byType} labelOf={lookup(INCOME_TYPE_LABEL)} toneOf={() => 'success'} />
              <ShareList title="Por fuente" slices={income.bySource} labelOf={lookup(INCOME_SOURCE_LABEL)} toneOf={() => 'success'} />
              <ShareList title="Por frecuencia" slices={income.byFrequency} labelOf={lookup(INCOME_FREQUENCY_LABEL)} toneOf={() => 'success'} />
            </div>
          )}
        </>
      )}
      <ReportDetailModal
        isOpen={selected !== null}
        title={selected?.label ?? ''}
        icon={selected?.kind === 'merchant' ? 'storefront' : 'category'}
        description={`${selected?.kind === 'merchant' ? 'Comercio' : 'Categoría'} · ${kind === 'EXPENSE' ? 'Gastos' : 'Ingresos'} de ${periodText} en ${currency === 'PEN' ? 'soles' : 'dólares'}`}
        currency={currency}
        shareNoun={noun}
        detail={detail.detail}
        isLoading={detail.isLoading}
        hasError={detail.hasError}
        onRetry={detail.retry}
        rows={detail.rows}
        hasMoreRows={detail.hasMore}
        isLoadingMore={detail.isLoadingMore}
        hasRowsError={detail.hasRowsError}
        onLoadMore={detail.loadMore}
        onSelectRow={(id) => navigate(withId(PATHS.transaction, id))}
        onOpenMovements={openMovements}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
