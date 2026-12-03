/**
 * Tests of the report drill-down with mocked services (S5, S8, S11, C2, C5).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ReportsPage } from '@/pages/ReportsPage';

const { transactions, accounts, cards } = vi.hoisted(() => ({
  transactions: { getExpenseReport: vi.fn(), getIncomeReport: vi.fn(), getReportDetail: vi.fn(), list: vi.fn(), listCategories: vi.fn(), exportCsv: vi.fn() },
  accounts: { list: vi.fn() },
  cards: { list: vi.fn() },
}));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ profile: { preferredCurrency: 'PEN' } }) }));
vi.mock('@/context/ToastContext', () => ({ useToast: () => ({ notify: vi.fn() }) }));
vi.mock('@/services/transactions.service', () => ({ transactionsService: transactions }));
vi.mock('@/services/accounts.service', () => ({ accountsService: accounts }));
vi.mock('@/services/cards.service', () => ({ cardsService: cards }));

const empty = { monthly: [], byPaymentMethod: [], byEssentiality: [], byMood: [] };
const expense = { currency: 'PEN', total: 43633.92, average: 203.9, max: 1900, min: 2.5, transactions: 214, ...empty,
  topCategories: [{ label: 'Alquiler', key: 'cat-1', amount: 9500, share: 21.8 }],
  topMerchants: [{ label: 'Saga Falabella', key: 'Saga Falabella', amount: 3240, share: 7.4 }, { label: 'UNKNOWN', key: null, amount: 10, share: 0.1 }] };
const income = { currency: 'PEN', total: 500, average: 250, max: 300, min: 200, incomes: 2, monthly: [], byCategory: [{ label: 'Sueldo', key: 'cat-9', amount: 500, share: 100 }], byType: [], bySource: [], byFrequency: [] };
const detail = { currency: 'PEN', label: 'Alquiler', total: 9500, transactions: 5, average: 1900, share: 21.8, monthly: [{ label: '2026-01', amount: 1900, share: 20 }] };
const tx = (id: string) => ({ id, nature: 'EXPENSE', amount: 1900, currency: 'PEN', categoryId: 'cat-1', economicDate: '2026-05-01', instrumentId: 'acc-1', merchant: 'Inmobiliaria Lima', description: null, status: 'ACTIVE' });

function Where() { const location = useLocation(); return <p data-testid="where">{location.pathname + location.search}</p>; }
function renderPage() {
  return render(<MemoryRouter initialEntries={['/reportes']}><Routes><Route path="/reportes" element={<ReportsPage />} /><Route path="/movimientos" element={<Where />} /><Route path="/movimientos/:id" element={<Where />} /></Routes></MemoryRouter>);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 15));
  transactions.getExpenseReport.mockResolvedValue(expense);
  transactions.getIncomeReport.mockResolvedValue(income);
  transactions.getReportDetail.mockResolvedValue(detail);
  transactions.list.mockResolvedValue({ content: [tx('t1'), tx('t2')], page: 0, size: 10, totalElements: 12, totalPages: 2 });
  transactions.listCategories.mockResolvedValue([{ id: 'cat-1', name: 'Alquiler', nature: 'EXPENSE', status: 'ACTIVE' }]);
  accounts.list.mockResolvedValue([{ id: 'acc-1', alias: 'BCP Débito' }]);
  cards.list.mockResolvedValue([]);
});
afterEach(() => vi.useRealTimers());

it('opens the category detail from a ranking row and requests the C5 detail and the period movements', async () => {
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: 'Ver movimientos de Alquiler' }));
  const dialog = await screen.findByRole('dialog', { name: 'Alquiler' });
  expect(within(dialog).getByText('Categoría · Gastos de 2026 en soles')).toBeVisible();
  expect(await within(dialog).findByText('Movimientos · 5')).toBeVisible();
  expect(transactions.getReportDetail).toHaveBeenCalledWith({ nature: 'EXPENSE', year: 2026, month: undefined, currency: 'PEN', categoryId: 'cat-1' }, expect.anything());
  await waitFor(() => expect(transactions.list).toHaveBeenCalledWith({ from: '2026-01-01', to: '2026-12-31', currency: 'PEN', nature: 'EXPENSE', categoryId: 'cat-1', status: 'ACTIVE', page: 0, size: 10 }, expect.anything()));
  expect(await within(dialog).findAllByText('Inmobiliaria Lima · BCP Débito · 01 may.')).toHaveLength(2);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cargar más' }));
  await waitFor(() => expect(transactions.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.anything()));
});

it('opens the merchant detail and skips the unknown-merchant row', async () => {
  renderPage();
  expect(await screen.findByText('Sin comercio')).toBeVisible();
  expect(screen.queryByRole('button', { name: /Ver movimientos de Sin comercio/ })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Ver movimientos de Saga Falabella' }));
  const dialog = await screen.findByRole('dialog', { name: 'Saga Falabella' });
  expect(within(dialog).getByText('Comercio · Gastos de 2026 en soles')).toBeVisible();
  expect(transactions.getReportDetail).toHaveBeenCalledWith({ nature: 'EXPENSE', year: 2026, month: undefined, currency: 'PEN', merchant: 'Saga Falabella' }, expect.anything());
  await waitFor(() => expect(transactions.list).toHaveBeenCalledWith(expect.objectContaining({ merchant: 'Saga Falabella', nature: 'EXPENSE' }), expect.anything()));
});

it('navigates to /movimientos with the period, currency, nature and category as query params', async () => {
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: 'Ver movimientos de Alquiler' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Ver en Movimientos' }));
  const where = await screen.findByTestId('where');
  const url = new URL(where.textContent!, 'http://x');
  expect(url.pathname).toBe('/movimientos');
  expect(Object.fromEntries(url.searchParams)).toEqual({ from: '2026-01-01', to: '2026-12-31', currency: 'PEN', nature: 'EXPENSE', categoryId: 'cat-1' });
});

it('navigates with the merchant param for a merchant detail', async () => {
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: 'Ver movimientos de Saga Falabella' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Ver en Movimientos' }));
  const url = new URL((await screen.findByTestId('where')).textContent!, 'http://x');
  expect(Object.fromEntries(url.searchParams)).toEqual({ from: '2026-01-01', to: '2026-12-31', currency: 'PEN', nature: 'EXPENSE', merchant: 'Saga Falabella' });
});

it('opens the movement from a list row', async () => {
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: 'Ver movimientos de Alquiler' }));
  const dialog = await screen.findByRole('dialog', { name: 'Alquiler' });
  await userEvent.click((await within(dialog).findAllByRole('button', { name: /Inmobiliaria Lima/ }))[0]);
  expect(await screen.findByTestId('where')).toHaveTextContent('/movimientos/t1');
});

it('opens the income category detail with INCOME wording and no merchant table', async () => {
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: 'Ingresos' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Ver movimientos de Sueldo' }));
  const dialog = await screen.findByRole('dialog', { name: 'Sueldo' });
  expect(within(dialog).getByText('Categoría · Ingresos de 2026 en soles')).toBeVisible();
  expect(transactions.getReportDetail).toHaveBeenCalledWith({ nature: 'INCOME', year: 2026, month: undefined, currency: 'PEN', categoryId: 'cat-9' }, expect.anything());
  expect(screen.queryByRole('table', { name: 'Top 10 comercios' })).not.toBeInTheDocument();
});

it('closes the detail without leaving the report', async () => {
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: 'Ver movimientos de Alquiler' }));
  const dialog = await screen.findByRole('dialog', { name: 'Alquiler' });
  await userEvent.click(within(dialog).getAllByRole('button', { name: 'Cerrar' }).at(-1)!);
  expect(screen.queryByRole('dialog', { name: 'Alquiler' })).not.toBeInTheDocument();
  expect(screen.getByText('Gasto total')).toBeVisible();
});
