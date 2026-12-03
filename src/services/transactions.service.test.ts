/**
 * Tests of the transactions service.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/services/api-client';

vi.mock('@/services/api-client', () => ({
  apiClient: { getCsv: vi.fn().mockResolvedValue({ content: 'csv', fileName: 'server.csv' }), get: vi.fn().mockResolvedValue([]), post: vi.fn().mockResolvedValue({}), put: vi.fn().mockResolvedValue({}), delete: vi.fn().mockResolvedValue(undefined) },
}));

beforeEach(() => vi.clearAllMocks());
import { transactionsService } from '@/services/transactions.service';

describe('transactionsService', () => {
  it('calls POST for voidTransaction', async () => {
    await transactionsService.voidTransaction('t1', 'dup');
    expect(apiClient.post).toHaveBeenCalledWith('/transactions/t1/voids', { reason: 'dup' });
  });
  it('calls GET for listCategories', async () => {
    await transactionsService.listCategories('EXPENSE');
    expect(apiClient.get).toHaveBeenCalledWith('/categories', { params: { nature: 'EXPENSE' }, signal: undefined });
  });
  it('calls POST for createCategory', async () => {
    await transactionsService.createCategory('Viajes', 'EXPENSE');
    expect(apiClient.post).toHaveBeenCalledWith('/categories', { name: 'Viajes', nature: 'EXPENSE' });
  });
  it('calls GET for exportCsv', async () => {
  const { signal } = new AbortController();
    await transactionsService.exportCsv('2026-01-01', '2026-01-31', 'PEN', signal);
    expect(apiClient.getCsv).toHaveBeenCalledWith('/transactions', { params: { from: '2026-01-01', to: '2026-01-31', currency: 'PEN' }, signal });
  });
  it('maps merchant suggestions to names', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce([{ name: 'Tambo' }]);
    await expect(transactionsService.suggestMerchants('Ta')).resolves.toEqual(['Tambo']);
  });
  it('calls GET /report-details/me with the category target (S5, C5)', async () => {
    const { signal } = new AbortController();
    await transactionsService.getReportDetail({ nature: 'EXPENSE', year: 2026, month: 11, currency: 'PEN', categoryId: 'c1' }, signal);
    expect(apiClient.get).toHaveBeenCalledWith('/report-details/me', { params: { nature: 'EXPENSE', year: 2026, month: 11, currency: 'PEN', categoryId: 'c1' }, signal });
  });
  it('calls GET /report-details/me with the merchant target and a whole year (S5, C5)', async () => {
    await transactionsService.getReportDetail({ nature: 'EXPENSE', year: 2026, currency: 'USD', merchant: 'Tambo' });
    expect(apiClient.get).toHaveBeenCalledWith('/report-details/me', { params: { nature: 'EXPENSE', year: 2026, currency: 'USD', merchant: 'Tambo' }, signal: undefined });
  });
  it('lists transactions forwarding the merchant filter (S8, C4)', async () => {
    await transactionsService.list({ merchant: 'Tambo', currency: 'PEN' });
    expect(apiClient.get).toHaveBeenCalledWith('/transactions', { params: { merchant: 'Tambo', currency: 'PEN' }, signal: undefined });
  });
});

describe('transactionsService splits (C1)', () => {
  const base = { amount: 100, currency: 'PEN' as const, categoryId: 'k1', economicDate: '2026-06-03', paymentMethodKind: null, instrumentId: null, cycleClosingDate: null, description: null, merchant: null, essentiality: null, mood: null, incomeType: null, incomeSource: null, incomeFrequency: null };
  const splits = [{ categoryId: 'k1', amount: 70 }, { categoryId: 'k2', amount: 30 }];
  it('posts and puts the splits as given', async () => {
    await transactionsService.register({ ...base, nature: 'EXPENSE', splits });
    expect(apiClient.post).toHaveBeenCalledWith('/transactions', expect.objectContaining({ splits }));
    await transactionsService.update('t1', { ...base, splits });
    expect(apiClient.put).toHaveBeenCalledWith('/transactions/t1', expect.objectContaining({ splits }));
  });
  it('sends no splits key for a single category', async () => {
    await transactionsService.register({ ...base, nature: 'EXPENSE' });
    expect(vi.mocked(apiClient.post).mock.calls[0][1]).not.toHaveProperty('splits');
  });
});
