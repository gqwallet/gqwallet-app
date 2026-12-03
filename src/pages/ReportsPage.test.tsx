/**
 * Tests that payment instruments retain their server labels and slices.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ReportsPage } from '@/pages/ReportsPage';

vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ profile: { preferredCurrency: 'PEN' } }) }));
vi.mock('@/context/ToastContext', () => ({ useToast: () => ({ notify: vi.fn() }) }));
const { state } = vi.hoisted(() => ({ state: { extra: {} as Record<string, unknown> } }));
vi.mock('@/hooks/useReports', () => ({ useReports: (kind: 'EXPENSE' | 'INCOME') => kind === 'INCOME' ? ({ expense: null, income: { total: 500, average: 250, max: 300, min: 200, incomes: 2, monthly: [], byCategory: [{ label: 'Sueldo', key: 'cat-9', amount: 500, share: 100 }], byType: [], bySource: [], byFrequency: [], ...state.extra }, isLoading: false, error: null, exportCsv: vi.fn(), isExporting: false }) : ({ expense: { ...{ total: 100, average: 25, max: 40, min: 10, transactions: 4, monthly: [], topCategories: [], topMerchants: [], byPaymentMethod: [
  { label: 'ACCOUNT', amount: 40, share: 40 },
  { label: 'Visa Interbank', amount: 30, share: 30 },
  { label: 'Sin medio de pago', amount: 20, share: 20 },
  { label: 'Medio no disponible', amount: 10, share: 10 },
], byEssentiality: [], byMood: [] }, ...state.extra }, income: null, isLoading: false, error: null, exportCsv: vi.fn(), isExporting: false }) }));
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 10, 15)); state.extra = {}; });
afterEach(() => vi.useRealTimers());
const renderPage = () => render(<MemoryRouter><ReportsPage /></MemoryRouter>);

it('renders each payment instrument exactly as returned without translating aliases', () => {
  renderPage();
  for (const label of ['ACCOUNT', 'Visa Interbank', 'Sin medio de pago', 'Medio no disponible']) {
    expect(screen.getByRole('progressbar', { name: label })).toBeVisible();
  }
  expect(screen.queryByText('Cuentas')).not.toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'ACCOUNT' })).toHaveAttribute('aria-valuenow', '40');
});

it('does not show the new indicators when the API omits the new fields', () => {
  renderPage();
  expect(screen.queryByText(/^Variación vs\./)).not.toBeInTheDocument();
  expect(screen.queryByText('Gasto diario promedio')).not.toBeInTheDocument();
  expect(screen.getByText('Gasto total')).toBeVisible();
});

it('shows variation vs. the previous period and the daily average with their help triggers (S6, S11)', () => {
  state.extra = { previousTotal: 38820.1, variation: 12.4, dailyAverage: 119.54 };
  renderPage();
  const variation = screen.getByText('Variación vs. 2025').closest('[data-stat-card]')!;
  expect(variation).toHaveTextContent('+12.4 %');
  expect(variation).toHaveTextContent('S/ 38,820.10 en 2025');
  const daily = screen.getByText('Gasto diario promedio').closest('[data-stat-card]')!;
  expect(daily).toHaveTextContent('S/ 119.54');
  expect(daily).toHaveTextContent('Sobre 319 días');
  expect(screen.getByRole('button', { name: 'Información sobre Variación del reporte' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Información sobre Promedio diario del reporte' })).toBeVisible();
});

it('renders null variation and daily average as a dash with a reason (S6)', () => {
  state.extra = { previousTotal: 0, variation: null, dailyAverage: null };
  renderPage();
  const variation = screen.getByText('Variación vs. 2025').closest('[data-stat-card]')!;
  expect(variation).toHaveTextContent('—');
  expect(variation).toHaveTextContent('Sin gastos en 2025');
  const daily = screen.getByText('Gasto diario promedio').closest('[data-stat-card]')!;
  expect(daily).toHaveTextContent('—');
  expect(daily).toHaveTextContent('El periodo aún no empieza');
});

it('shows a decrease with a minus sign', () => {
  state.extra = { previousTotal: 200, variation: -50, dailyAverage: 1 };
  renderPage();
  expect(screen.getByText('Variación vs. 2025').closest('[data-stat-card]')).toHaveTextContent('−50.0 %');
});

it('shows the category share donut with the top four and the rest from server shares (S6)', () => {
  state.extra = { previousTotal: 1, variation: 1, dailyAverage: 1, topCategories: [
    { label: 'A', key: 'a', amount: 30, share: 30 }, { label: 'B', key: 'b', amount: 20, share: 20 }, { label: 'C', key: 'c', amount: 10, share: 10 },
    { label: 'D', key: 'd', amount: 10, share: 10 }, { label: 'E', key: 'e', amount: 10, share: 10 }, { label: 'F', key: 'f', amount: 5, share: 5 },
  ] };
  renderPage();
  expect(screen.getByText('Participación por categoría')).toBeVisible();
  expect(screen.getByRole('img', { name: 'Participación por categoría' })).toBeVisible();
  for (const name of ['A', 'B', 'C', 'D']) expect(screen.getByRole('progressbar', { name })).toBeVisible();
  expect(screen.queryByRole('progressbar', { name: 'E' })).not.toBeInTheDocument();
  expect(screen.getByRole('progressbar', { name: 'Otras 2 categorías' })).toHaveAttribute('aria-valuenow', '30');
});

it('uses income wording for the new indicators (S6)', async () => {
  state.extra = { previousTotal: 250, variation: 100, dailyAverage: 1.5 };
  renderPage();
  await userEvent.click(screen.getByRole('button', { name: 'Ingresos' }));
  expect(screen.getByText('Ingreso diario promedio')).toBeVisible();
  expect(screen.getByText('Variación vs. 2025')).toBeVisible();
  expect(screen.queryByText('Gasto diario promedio')).not.toBeInTheDocument();
});
