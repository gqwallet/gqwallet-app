/**
 * Tests of the copy preview hook (S2, S3).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/types/api';
vi.mock('@/services/budgets.service', () => ({ budgetsService: { list: vi.fn() } }));
import { budgetsService } from '@/services/budgets.service';
import { useCopyPreview } from '@/hooks/useCopyPreview';

const limit = (categoryId: string) => ({ id: `b-${categoryId}`, categoryId, limit: 10 });

beforeEach(() => vi.resetAllMocks());

describe('useCopyPreview', () => {
  it('counts source, existing and to-create limits of the visible currency only', async () => {
    vi.mocked(budgetsService.list).mockImplementation((period) => Promise.resolve(period === '2026-11' ? [limit('a'), limit('b'), limit('c')] : [limit('a')]) as never);
    const { result } = renderHook(() => useCopyPreview('2026-11', '2026-12', 'PEN'));
    await waitFor(() => expect(result.current.counts).toEqual({ source: 3, existing: 1, toCreate: 2 }));
    expect(budgetsService.list).toHaveBeenCalledWith('2026-11', 'PEN', expect.anything());
    expect(budgetsService.list).toHaveBeenCalledWith('2026-12', 'PEN', expect.anything());
    expect(result.current.error).toBeNull();
  });

  it('does not load while there is no source month', () => {
    const { result } = renderHook(() => useCopyPreview(null, '2026-12', 'PEN'));
    expect(budgetsService.list).not.toHaveBeenCalled();
    expect(result.current.counts).toBeNull();
  });

  it('exposes the failure and recovers on retry instead of swallowing it', async () => {
    vi.mocked(budgetsService.list).mockRejectedValueOnce(new ApiError(500)).mockResolvedValue([limit('a')] as never);
    const { result } = renderHook(() => useCopyPreview('2026-11', '2026-12', 'PEN'));
    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.counts).toBeNull();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.counts).not.toBeNull());
    expect(result.current.error).toBeNull();
  });
});
