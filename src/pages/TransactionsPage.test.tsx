/**
 * Tests of the history filters initialised from the URL (S8).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TransactionsPage } from '@/pages/TransactionsPage';

const { history } = vi.hoisted(() => ({ history: vi.fn() }));
vi.mock('@/hooks/useTransactionHistory', () => ({ useTransactionHistory: (...args: unknown[]) => history(...args) }));
vi.mock('@/hooks/useCategories', () => ({ useCategories: (nature: string) => ({ categories: nature === 'EXPENSE' ? [{ id: 'cat-1', name: 'Alquiler', nature: 'EXPENSE', status: 'ACTIVE' }] : [] }) }));
vi.mock('@/hooks/useInstruments', () => ({ useInstruments: () => ({ instruments: { accounts: [], cards: [], names: {} } }) }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 15));
  history.mockReturnValue({ data: { days: [], totals: [], hasMore: false }, isLoading: false, error: null, refetch: vi.fn(), hasMore: false, isLoadingMore: false, loadMore: vi.fn() });
});
afterEach(() => { vi.useRealTimers(); history.mockReset(); });

const renderAt = (url: string) => render(<MemoryRouter initialEntries={[url]}><TransactionsPage /></MemoryRouter>);
const lastFilter = () => history.mock.calls.at(-1)![0];

it('keeps the current-month default without params', () => {
  renderAt('/movimientos');
  expect(lastFilter()).toMatchObject({ from: '2026-11-01', to: '2026-11-30', currency: undefined, nature: undefined, categoryId: undefined, merchant: undefined });
  expect(screen.getByText('Mes: Noviembre 2026')).toBeVisible();
  expect(screen.getByText('Moneda: Todas')).toBeVisible();
  expect(screen.queryByText(/^Comercio:/)).not.toBeInTheDocument();
  expect(screen.queryByText('Limpiar filtros')).not.toBeInTheDocument();
});

it('reads from, to, currency, nature, categoryId and merchant from the URL', () => {
  renderAt('/movimientos?from=2026-01-01&to=2026-12-31&currency=USD&nature=EXPENSE&categoryId=cat-1&merchant=Saga%20Falabella');
  expect(lastFilter()).toMatchObject({ from: '2026-01-01', to: '2026-12-31', currency: 'USD', nature: 'EXPENSE', categoryId: 'cat-1', merchant: 'Saga Falabella' });
  expect(screen.getByText('Mes: Rango')).toBeVisible();
  expect(screen.getByText('Moneda: USD')).toBeVisible();
  expect(screen.getByText('Comercio: Saga Falabella')).toBeVisible();
});

it('shows a full month range as that month', () => {
  renderAt('/movimientos?from=2026-10-01&to=2026-10-31&currency=PEN&nature=INCOME&categoryId=cat-9');
  expect(lastFilter()).toMatchObject({ from: '2026-10-01', to: '2026-10-31', currency: 'PEN', nature: 'INCOME', categoryId: 'cat-9' });
  expect(screen.getByText('Mes: Octubre 2026')).toBeVisible();
});

it('ignores invalid params', () => {
  renderAt('/movimientos?currency=EUR&nature=OTHER&from=ayer');
  expect(lastFilter()).toMatchObject({ from: '2026-11-01', to: '2026-11-30', currency: undefined, nature: undefined });
});

it('removes the merchant filter with its chip', async () => {
  renderAt('/movimientos?from=2026-11-01&to=2026-11-30&currency=PEN&merchant=Tambo');
  await userEvent.click(screen.getByRole('button', { name: 'Quitar filtro de comercio Tambo' }));
  expect(screen.queryByText('Comercio: Tambo')).not.toBeInTheDocument();
  expect(lastFilter().merchant).toBeUndefined();
  expect(lastFilter()).toMatchObject({ currency: 'PEN' });
});

it('passes the name of the filtered category so split rows are titled by it', () => {
  renderAt('/movimientos?categoryId=cat-1');
  expect(history.mock.calls.at(-1)![2]).toBe('Alquiler');
  history.mockClear();
  renderAt('/movimientos');
  expect(history.mock.calls.at(-1)![2]).toBeNull();
});
