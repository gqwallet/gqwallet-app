/**
 * Tests of the new and detail movement pages with split expenses (S2, S5, S9; Figma 07.9, 08.3).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NewTransactionPage } from '@/pages/NewTransactionPage';
import { TransactionDetailPage } from '@/pages/TransactionDetailPage';
import type { Transaction } from '@/types/transaction';

const { form, notify } = vi.hoisted(() => ({ form: vi.fn(), notify: vi.fn() }));
vi.mock('@/hooks/useTransactionForm', () => ({ useTransactionForm: (...args: unknown[]) => form(...args) }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ profile: { preferredCurrency: 'PEN' } }) }));
vi.mock('@/context/ToastContext', () => ({ useToast: () => ({ notify }) }));

const category = (id: string, name: string) => ({ id, name, nature: 'EXPENSE' as const, status: 'ACTIVE' as const });
const lookups = { expenseCategories: [category('k1', 'Comida'), category('k2', 'Limpieza')], incomeCategories: [], accounts: [], cards: [] };
const transaction: Transaction = {
  id: 't1', nature: 'EXPENSE', amount: 100, currency: 'PEN', categoryId: 'k1', economicDate: '2026-06-03', paymentMethodKind: null, instrumentId: null, cycleClosingDate: null,
  description: null, merchant: null, essentiality: null, mood: null, incomeType: null, incomeSource: null, incomeFrequency: null, paymentDueId: null, status: 'ACTIVE', voidReason: null,
  registeredAt: '2026-06-03T12:00:00Z', updatedAt: null,
  splits: [{ categoryId: 'k1', categoryName: 'Comida', amount: 70 }, { categoryId: 'k2', categoryName: 'Limpieza', amount: 30 }],
};
const state = (overrides: Record<string, unknown> = {}) => ({
  lookups, transaction: null, isLoading: false, loadError: null, register: vi.fn().mockResolvedValue({}), update: vi.fn().mockResolvedValue({}), voidWithReason: vi.fn(),
  isSaving: false, saveError: null, findZeroLimit: vi.fn().mockResolvedValue(false), suggestMerchants: vi.fn().mockResolvedValue([]), ...overrides,
});

beforeEach(() => { vi.clearAllMocks(); });

describe('NewTransactionPage', () => {
  it('registers a split expense with its parts and names the principal category plus the rest in the toast', async () => {
    const hook = state();
    form.mockReturnValue(hook);
    render(<MemoryRouter><NewTransactionPage /></MemoryRouter>);
    await userEvent.type(screen.getByLabelText('Importe'), '100');
    await userEvent.click(screen.getByRole('button', { name: 'Dividir en varias categorías' }));
    await userEvent.click(screen.getAllByRole('button', { name: /^Categoría 1/ })[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Comida' }));
    await userEvent.click(screen.getByRole('button', { name: /^Categoría 2/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Limpieza' }));
    await userEvent.type(screen.getAllByLabelText('Monto')[0], '70');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar gasto' }));
    await waitFor(() => expect(hook.register).toHaveBeenCalled());
    expect(hook.register).toHaveBeenCalledWith(expect.objectContaining({ categoryId: 'k1', amount: 100, splits: [{ categoryId: 'k1', amount: 70 }, { categoryId: 'k2', amount: 30 }] }));
    expect(notify).toHaveBeenCalledWith({ title: 'Gasto registrado', detail: 'S/ 100.00 en Comida + 1' });
  });
  it('registers a single-category expense exactly as before', async () => {
    const hook = state();
    form.mockReturnValue(hook);
    render(<MemoryRouter><NewTransactionPage /></MemoryRouter>);
    await userEvent.type(screen.getByLabelText('Importe'), '50');
    await userEvent.click(screen.getByRole('button', { name: /^Categoría/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Comida' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar gasto' }));
    await waitFor(() => expect(hook.register).toHaveBeenCalled());
    expect(vi.mocked(hook.register).mock.calls[0][0]).not.toHaveProperty('splits');
    expect(notify).toHaveBeenCalledWith({ title: 'Gasto registrado', detail: 'S/ 50.00 en Comida' });
  });
  it('clears the split when switching to Ingreso', async () => {
    form.mockReturnValue(state({ lookups: { ...lookups, incomeCategories: [{ id: 'i1', name: 'Sueldo', nature: 'INCOME', status: 'ACTIVE' }] } }));
    render(<MemoryRouter><NewTransactionPage /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Dividir en varias categorías' }));
    expect(screen.getByText('Categorías · 2 de 5')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Ingreso' }));
    expect(screen.queryByText(/Categorías · /)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dividir en varias categorías' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Gasto' }));
    expect(screen.queryByText(/Categorías · /)).not.toBeInTheDocument();
  });
  it('asks for confirmation when any part has a zero limit', async () => {
    const hook = state({ findZeroLimit: vi.fn().mockImplementation(async (id: string) => id === 'k2') });
    form.mockReturnValue(hook);
    render(<MemoryRouter><NewTransactionPage /></MemoryRouter>);
    await userEvent.type(screen.getByLabelText('Importe'), '100');
    await userEvent.click(screen.getByRole('button', { name: 'Dividir en varias categorías' }));
    await userEvent.click(screen.getAllByRole('button', { name: /^Categoría 1/ })[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Comida' }));
    await userEvent.click(screen.getByRole('button', { name: /^Categoría 2/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Limpieza' }));
    await userEvent.type(screen.getAllByLabelText('Monto')[0], '70');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar gasto' }));
    expect(await screen.findByText(/Decidiste no gastar en Limpieza/)).toBeVisible();
    expect(hook.register).not.toHaveBeenCalled();
  });
});

describe('TransactionDetailPage', () => {
  const renderDetail = () => render(<MemoryRouter initialEntries={['/movimientos/t1']}><Routes><Route path="/movimientos/:id" element={<TransactionDetailPage />} /></Routes></MemoryRouter>);
  it('prefills the parts, titles with the principal category plus the rest and saves the edit with splits', async () => {
    const hook = state({ transaction });
    form.mockReturnValue(hook);
    renderDetail();
    expect(screen.getByRole('heading', { name: 'Comida + 1 · S/ 100.00' })).toBeVisible();
    expect(screen.getAllByLabelText('Monto').map((field) => (field as HTMLInputElement).value)).toEqual(['70.00', '30.00']);
    await userEvent.clear(screen.getAllByLabelText('Monto')[0]);
    await userEvent.type(screen.getAllByLabelText('Monto')[0], '60');
    await userEvent.clear(screen.getAllByLabelText('Monto')[1]);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(hook.update).toHaveBeenCalled());
    expect(hook.update).toHaveBeenCalledWith(expect.objectContaining({ categoryId: 'k1', splits: [{ categoryId: 'k1', amount: 60 }, { categoryId: 'k2', amount: 40 }] }));
    expect(notify).toHaveBeenCalledWith({ title: 'Cambios guardados', detail: 'Comida + 1 · S/ 100.00' });
  });
  it('edits a single-category expense as before', async () => {
    const hook = state({ transaction: { ...transaction, splits: [] } });
    form.mockReturnValue(hook);
    renderDetail();
    expect(screen.getByRole('heading', { name: 'Comida · S/ 100.00' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(hook.update).toHaveBeenCalled());
    expect(vi.mocked(hook.update).mock.calls[0][0]).not.toHaveProperty('splits');
    expect(notify).toHaveBeenCalledWith({ title: 'Cambios guardados', detail: 'Comida · S/ 100.00' });
  });
});
