/**
 * Tests of the report detail hook (S5, C5).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/types/api';

const { transactions, accounts, cards } = vi.hoisted(() => ({
  transactions: { getReportDetail: vi.fn(), list: vi.fn(), listCategories: vi.fn() },
  accounts: { list: vi.fn() },
  cards: { list: vi.fn() },
}));
vi.mock('@/services/transactions.service', () => ({ transactionsService: transactions }));
vi.mock('@/services/accounts.service', () => ({ accountsService: accounts }));
vi.mock('@/services/cards.service', () => ({ cardsService: cards }));
import { useReportDetail } from '@/hooks/useReportDetail';

const detail = { currency: 'PEN', label: 'Alquiler', total: 9500, transactions: 3, average: 3166.67, share: 21.8, monthly: [] };
const tx = (id: string, merchant: string | null = 'Inmobiliaria Lima') => ({ id, nature: 'EXPENSE', amount: 1900, currency: 'PEN', categoryId: 'cat-1', economicDate: '2026-05-01', instrumentId: 'acc-1', merchant, description: null, status: 'ACTIVE' });
const page = (number: number, ids: string[], totalPages: number) => ({ content: ids.map((id) => tx(id)), page: number, size: 10, totalElements: 3, totalPages });
const scope = { nature: 'EXPENSE' as const, year: 2026, month: 5, currency: 'PEN' as const };

beforeEach(() => {
  vi.resetAllMocks();
  transactions.getReportDetail.mockResolvedValue(detail);
  transactions.listCategories.mockResolvedValue([{ id: 'cat-1', name: 'Alquiler', nature: 'EXPENSE', status: 'ACTIVE' }]);
  accounts.list.mockResolvedValue([{ id: 'acc-1', alias: 'BCP Débito' }]);
  cards.list.mockResolvedValue([]);
});

describe('useReportDetail', () => {
  it('does nothing without a target', () => {
    const { result } = renderHook(() => useReportDetail(null, scope));
    expect(transactions.getReportDetail).not.toHaveBeenCalled();
    expect(transactions.list).not.toHaveBeenCalled();
    expect(result.current.detail).toBeNull();
  });

  it('requests the detail and the period movements of a category (C5, S5)', async () => {
    transactions.list.mockResolvedValue(page(0, ['t1', 't2'], 2));
    const { result } = renderHook(() => useReportDetail({ kind: 'category', key: 'cat-1', label: 'Alquiler' }, scope));
    await waitFor(() => expect(result.current.rows).toHaveLength(2));
    expect(transactions.getReportDetail).toHaveBeenCalledWith({ nature: 'EXPENSE', year: 2026, month: 5, currency: 'PEN', categoryId: 'cat-1' }, expect.anything());
    expect(transactions.list).toHaveBeenCalledWith({ from: '2026-05-01', to: '2026-05-31', currency: 'PEN', nature: 'EXPENSE', categoryId: 'cat-1', status: 'ACTIVE', page: 0, size: 10 }, expect.anything());
    expect(result.current.detail).toEqual(detail);
    expect(result.current.rows[0]).toMatchObject({ id: 't1', title: 'Alquiler', detail: 'Inmobiliaria Lima · BCP Débito · 01 may.', amount: 1900, currency: 'PEN', isIncome: false });
  });

  it('filters by merchant for a whole year and loads the next page', async () => {
    transactions.list.mockResolvedValueOnce(page(0, ['t1'], 2)).mockResolvedValueOnce(page(1, ['t2'], 2));
    const { result } = renderHook(() => useReportDetail({ kind: 'merchant', key: 'Saga Falabella', label: 'Saga Falabella' }, { ...scope, month: undefined }));
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    expect(transactions.getReportDetail).toHaveBeenCalledWith({ nature: 'EXPENSE', year: 2026, month: undefined, currency: 'PEN', merchant: 'Saga Falabella' }, expect.anything());
    expect(transactions.list).toHaveBeenCalledWith(expect.objectContaining({ from: '2026-01-01', to: '2026-12-31', merchant: 'Saga Falabella', page: 0 }), expect.anything());
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.rows.map((row) => row.id)).toEqual(['t1', 't2']));
    expect(transactions.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.anything());
    expect(result.current.hasMore).toBe(false);
  });

  it('exposes detail failures and retries them', async () => {
    transactions.list.mockResolvedValue(page(0, [], 1));
    transactions.getReportDetail.mockRejectedValueOnce(new ApiError(500));
    const { result } = renderHook(() => useReportDetail({ kind: 'category', key: 'cat-1', label: 'Alquiler' }, scope));
    await waitFor(() => expect(result.current.hasError).toBe(true));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.detail).toEqual(detail));
    expect(result.current.hasError).toBe(false);
  });
});

describe('useReportDetail split expenses (S5, C3)', () => {
  it('shows the category portion as the amount with the whole total in the detail', async () => {
    transactions.list.mockResolvedValue({ content: [{ ...tx('t1'), amount: 100, categoryAmount: 70 }, { ...tx('t2'), amount: 45.9, categoryAmount: 45.9 }, tx('t3')], page: 0, size: 10, totalElements: 3, totalPages: 1 });
    const { result } = renderHook(() => useReportDetail({ kind: 'category', key: 'cat-1', label: 'Alquiler' }, scope));
    await waitFor(() => expect(result.current.rows).toHaveLength(3));
    expect(result.current.rows[0]).toMatchObject({ id: 't1', title: 'Alquiler', amount: 70, isSplit: true, detail: 'Inmobiliaria Lima · BCP Débito · 01 may. · Parte de S/ 100.00' });
    expect(result.current.rows[1]).toMatchObject({ amount: 45.9, isSplit: false, detail: 'Inmobiliaria Lima · BCP Débito · 01 may.' });
    expect(result.current.rows[2]).toMatchObject({ amount: 1900, isSplit: false });
  });
  it('keeps whole amounts in a merchant detail', async () => {
    transactions.list.mockResolvedValue({ content: [{ ...tx('t1'), amount: 100, splits: [{ categoryId: 'cat-1', categoryName: 'Alquiler', amount: 70 }, { categoryId: 'cat-2', categoryName: 'Otro', amount: 30 }] }], page: 0, size: 10, totalElements: 1, totalPages: 1 });
    const { result } = renderHook(() => useReportDetail({ kind: 'merchant', key: 'Saga', label: 'Saga' }, scope));
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    expect(result.current.rows[0]).toMatchObject({ amount: 100, isSplit: false });
  });
});
