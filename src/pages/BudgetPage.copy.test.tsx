/**
 * Tests of the copy limits flow on the budget page with mocked services (S1 to S4, S11).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BudgetPage } from '@/pages/BudgetPage';
import { ApiError } from '@/types/api';

const { notify, budgets, transactions } = vi.hoisted(() => ({
  notify: vi.fn(),
  budgets: { list: vi.fn(), getStatus: vi.fn(), copy: vi.fn(), create: vi.fn(), update: vi.fn() },
  transactions: { listCategories: vi.fn() },
}));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ profile: { preferredCurrency: 'PEN' } }) }));
vi.mock('@/context/ToastContext', () => ({ useToast: () => ({ notify }) }));
vi.mock('@/services/budgets.service', () => ({ budgetsService: budgets }));
vi.mock('@/services/transactions.service', () => ({ transactionsService: transactions }));

const limits = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `b${index}`, categoryId: `c${index}`, limit: 100 }));
const line = (index: number) => ({ categoryId: `c${index}`, categoryName: `Categoría ${index}`, limit: 100, consumption: 10, balance: 90, usage: 10, state: 'NORMAL' });
const status = (count: number) => ({ period: '2026-12', currency: 'PEN', totalLimit: count * 100, totalConsumption: 0, budgetedConsumption: 0, unbudgetedConsumption: 0, totalUsage: count ? 0 : null, lines: Array.from({ length: count }, (_, index) => line(index)) });

/** Source `2026-11` has nine limits; the others have `target` limits. */
function mockData(target: number) {
  budgets.list.mockImplementation((period: string) => Promise.resolve(limits(period === '2026-11' ? 9 : target)));
  budgets.getStatus.mockImplementation(() => Promise.resolve(status(target)));
  budgets.copy.mockResolvedValue({ fromPeriod: '2026-11', toPeriod: '2026-12', created: 9 });
  transactions.listCategories.mockResolvedValue([]);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

it('resets the source to the month before the target every time the modal opens and copies the visible currency (S1, S3, S4)', async () => {
  vi.setSystemTime(new Date(2026, 10, 15));
  mockData(0);
  render(<BudgetPage />);
  await screen.findByText(/Límites por categoría para noviembre 2026/);
  await userEvent.click(screen.getAllByRole('button', { name: 'Copiar límites' })[0]);
  expect(await screen.findByText('Copiar desde · octubre 2026')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

  await userEvent.click(screen.getByRole('button', { name: 'Noviembre 2026' }));
  await userEvent.click(screen.getByRole('button', { name: 'Diciembre 2026' }));
  await screen.findByText(/Límites por categoría para diciembre 2026/);
  await userEvent.click(screen.getAllByRole('button', { name: 'Copiar límites' })[0]);

  const dialog = await screen.findByRole('dialog', { name: 'Copiar límites a diciembre 2026' });
  expect(within(dialog).getByText('Copiar desde · noviembre 2026')).toBeVisible();
  await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Copiar límites' })).toBeEnabled());
  expect(budgets.list).toHaveBeenCalledWith('2026-11', 'PEN', expect.anything());
  await userEvent.click(within(dialog).getByRole('button', { name: 'Copiar límites' }));
  await waitFor(() => expect(budgets.copy).toHaveBeenCalledWith('2026-11', '2026-12', 'PEN'));
  expect(budgets.copy).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Se crearon 9 límites desde noviembre' })));
  expect(screen.queryByRole('dialog', { name: /Copiar límites/ })).not.toBeInTheDocument();
});

it('shows the copy error inside the modal, keeps it open and does not toast success (S2)', async () => {
  vi.setSystemTime(new Date(2026, 11, 10));
  mockData(0);
  budgets.copy.mockRejectedValue(new ApiError(500));
  render(<BudgetPage />);
  await userEvent.click((await screen.findAllByRole('button', { name: 'Copiar límites' }))[0]);
  const dialog = await screen.findByRole('dialog', { name: 'Copiar límites a diciembre 2026' });
  await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Copiar límites' })).toBeEnabled());
  await userEvent.click(within(dialog).getByRole('button', { name: 'Copiar límites' }));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('No pudimos copiar los límites. Inténtalo de nuevo.');
  expect(notify).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog', { name: 'Copiar límites a diciembre 2026' })).toBeVisible();
});

it('shows "No pudimos calcular la copia" and recovers with Reintentar (S2)', async () => {
  vi.setSystemTime(new Date(2026, 11, 10));
  mockData(2);
  render(<BudgetPage />);
  await screen.findByText('Subtotal con presupuesto');
  budgets.list.mockImplementation(() => Promise.reject(new ApiError(500)));
  await userEvent.click(screen.getAllByRole('button', { name: 'Copiar límites' })[0]);
  const dialog = await screen.findByRole('dialog', { name: 'Copiar límites a diciembre 2026' });
  expect(await within(dialog).findByText('No pudimos calcular la copia')).toBeVisible();
  mockData(2);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Reintentar' }));
  await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Copiar límites' })).toBeEnabled());
  expect(within(dialog).queryByText('No pudimos calcular la copia')).not.toBeInTheDocument();
  expect(within(dialog).getByText('Se crearán en diciembre').parentElement).toHaveTextContent('7');
});

it('offers "Copiar desde <mes anterior>" in an empty month and opens the modal from it (S4)', async () => {
  vi.setSystemTime(new Date(2026, 11, 10));
  mockData(0);
  render(<BudgetPage />);
  expect(await screen.findByText('Diciembre aún no tiene límites')).toBeVisible();
  expect(await screen.findByText('Copia en un paso los 9 límites de noviembre y ajústalos después si hace falta.')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Copiar desde noviembre' }));
  const dialog = await screen.findByRole('dialog', { name: 'Copiar límites a diciembre 2026' });
  expect(within(dialog).getByText('Copiar desde · noviembre 2026')).toBeVisible();
});

it('does not show the empty-month state when the month has limits', async () => {
  vi.setSystemTime(new Date(2026, 11, 10));
  mockData(2);
  render(<BudgetPage />);
  await screen.findByText('Subtotal con presupuesto');
  expect(screen.queryByText('Diciembre aún no tiene límites')).not.toBeInTheDocument();
});
