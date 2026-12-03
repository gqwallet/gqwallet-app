/**
 * Tests of the expense split editor inside the movement form (S2, S3, S9 C1; Figma 07.8 to 07.11, 08.3).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TransactionForm, type TransactionFormProps } from '@/components/transactions/TransactionForm';
import type { Category, Transaction } from '@/types/transaction';

const categories: Category[] = ['Comida', 'Limpieza', 'Cuidado', 'Hogar', 'Ocio', 'Viajes'].map((name, index) => ({ id: `k${index + 1}`, name, nature: 'EXPENSE', status: 'ACTIVE' }));

function props(overrides: Partial<TransactionFormProps> = {}): TransactionFormProps {
  return {
    id: 'tx', nature: 'EXPENSE', categories, accounts: [], cards: [], defaultCurrency: 'PEN', today: '2026-11-08',
    onSubmit: vi.fn(), onSuggestMerchants: vi.fn().mockResolvedValue([]), onManageCategories: vi.fn(), ...overrides,
  };
}

const form = () => screen.getByLabelText('Importe').closest('form') as HTMLFormElement;
const choose = (open: string | RegExp | HTMLElement, name: string) => {
  fireEvent.click(typeof open === 'string' || open instanceof RegExp ? screen.getByRole('button', { name: open }) : open);
  fireEvent.click(screen.getByRole('button', { name }));
};
const pickers = () => screen.getAllByRole('button', { name: /^Categoría \d/ });
const amounts = () => screen.getAllByLabelText(/^(Monto|%)$/).filter((element) => element.tagName === 'INPUT') as HTMLInputElement[];
const summary = () => screen.getByRole('status');

function openSplit(total = '100') {
  fireEvent.change(screen.getByLabelText('Importe'), { target: { value: total } });
  choose(/Elige una categoría/, 'Comida');
  fireEvent.click(screen.getByRole('button', { name: 'Dividir en varias categorías' }));
}

describe('entry point (S3)', () => {
  it('is offered for expenses only', () => {
    const { rerender } = render(<TransactionForm {...props()} />);
    expect(screen.getByRole('button', { name: 'Dividir en varias categorías' })).toBeVisible();
    rerender(<TransactionForm {...props({ nature: 'INCOME' })} />);
    expect(screen.queryByRole('button', { name: 'Dividir en varias categorías' })).not.toBeInTheDocument();
  });
  it('starts with two parts keeping the chosen category and hides the single picker', () => {
    render(<TransactionForm {...props()} />);
    openSplit();
    expect(screen.getByText('Categorías · 2 de 5')).toBeVisible();
    expect(pickers()).toHaveLength(2);
    expect(within(pickers()[0]).getByText('Comida')).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Categoría Comida/ })).not.toBeInTheDocument();
  });
});

describe('parts (S2, S3)', () => {
  it('auto-completes the last part and keeps it in sync until edited', () => {
    render(<TransactionForm {...props()} />);
    openSplit();
    fireEvent.change(amounts()[0], { target: { value: '70' } });
    expect(amounts()[1]).toHaveValue('30.00');
    expect(screen.queryByText('Se completa con el saldo')).not.toBeInTheDocument();
    expect(summary()).toHaveTextContent('Asignado S/ 100.00 de S/ 100.00 · la última parte completa el saldo');
    fireEvent.change(screen.getByLabelText('Importe'), { target: { value: '200' } });
    expect(amounts()[1]).toHaveValue('130.00');
    fireEvent.change(amounts()[1], { target: { value: '100' } });
    fireEvent.change(amounts()[0], { target: { value: '60' } });
    expect(amounts()[1]).toHaveValue('100');
    expect(summary()).toHaveTextContent('Faltan S/ 40.00');
    fireEvent.change(amounts()[0], { target: { value: '100' } });
    expect(summary()).toHaveTextContent('Asignado S/ 200.00 de S/ 200.00');
    expect(summary()).not.toHaveTextContent('la última parte completa el saldo');
  });
  it('adds up to five parts and removes down to two', () => {
    render(<TransactionForm {...props()} />);
    openSplit();
    for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Agregar categoría' }));
    expect(screen.getByText('Categorías · 5 de 5')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Agregar categoría' })).not.toBeInTheDocument();
    for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Quitar categoría 2' }));
    expect(screen.getByText('Categorías · 2 de 5')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Quitar categoría 1' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Quitar categoría 2' })).toBeDisabled();
  });
  it('returns to a single category with the first one', () => {
    render(<TransactionForm {...props()} />);
    openSplit();
    choose(pickers()[0], 'Hogar');
    fireEvent.click(screen.getByRole('button', { name: 'Usar una sola categoría' }));
    expect(screen.getByRole('button', { name: /Categoría/ })).toHaveTextContent('Hogar');
    expect(screen.queryByText(/Categorías · /)).not.toBeInTheDocument();
  });
  it('converts percentages to soles and keeps the cent remainder on the last part', () => {
    render(<TransactionForm {...props()} />);
    openSplit('100.01');
    fireEvent.click(screen.getByRole('button', { name: '%' }));
    fireEvent.change(amounts()[0], { target: { value: '33.33' } });
    expect(screen.queryByText('= S/ 33.33')).not.toBeInTheDocument();
    expect(amounts()[1]).toHaveValue('66.67');
    expect(screen.getByText('= S/ 66.68')).toBeVisible();
    expect(summary()).toHaveTextContent('Asignado 100 % · S/ 100.01');
  });
  it('converts typed soles when switching mode', () => {
    render(<TransactionForm {...props()} />);
    openSplit();
    fireEvent.change(amounts()[0], { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: '%' }));
    expect(amounts()[0]).toHaveValue('70');
    expect(screen.getByText('= S/ 30.00')).toBeVisible();
    expect(screen.queryByText('= S/ 70.00')).not.toBeInTheDocument();
  });
});

describe('validation (S2)', () => {
  it('shows the live summary and blocks saving until the sum matches', () => {
    const input = props();
    render(<TransactionForm {...input} />);
    openSplit();
    choose(pickers()[1], 'Limpieza');
    fireEvent.change(amounts()[0], { target: { value: '70' } });
    expect(summary()).toHaveTextContent('Asignado S/ 100.00 de S/ 100.00');
    fireEvent.change(amounts()[1], { target: { value: '20' } });
    expect(summary()).toHaveTextContent('Faltan S/ 10.00');
    fireEvent.submit(form());
    expect(input.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Revisa los campos marcados')).toBeVisible();
  });
  it('flags the excess on the offending part', () => {
    const input = props();
    render(<TransactionForm {...input} />);
    openSplit();
    choose(pickers()[1], 'Limpieza');
    fireEvent.click(screen.getByRole('button', { name: 'Agregar categoría' }));
    choose(pickers()[2], 'Cuidado');
    fireEvent.change(amounts()[0], { target: { value: '70' } });
    fireEvent.change(amounts()[1], { target: { value: '20' } });
    fireEvent.change(amounts()[2], { target: { value: '20' } });
    expect(summary()).toHaveTextContent('Sobran S/ 10.00 por encima del importe');
    expect(screen.getByText('La suma supera el importe')).toBeVisible();
    expect(amounts()[2]).toHaveAttribute('aria-invalid', 'true');
    fireEvent.submit(form());
    expect(input.onSubmit).not.toHaveBeenCalled();
  });
  it('rejects a repeated category and a missing one', () => {
    const input = props();
    render(<TransactionForm {...input} />);
    openSplit();
    fireEvent.submit(form());
    expect(screen.getByText('Elige una categoría de gasto activa.')).toBeVisible();
    choose(pickers()[1], 'Comida');
    fireEvent.change(amounts()[0], { target: { value: '70' } });
    fireEvent.submit(form());
    expect(screen.getByText('Esta categoría ya está en el reparto.')).toBeVisible();
    expect(input.onSubmit).not.toHaveBeenCalled();
  });
});

describe('submit payload (C1)', () => {
  it('sends splits in order with the principal category and amounts in soles', () => {
    const input = props();
    render(<TransactionForm {...input} />);
    openSplit();
    choose(pickers()[1], 'Limpieza');
    fireEvent.change(amounts()[0], { target: { value: '70' } });
    fireEvent.submit(form());
    expect(input.onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      nature: 'EXPENSE', amount: 100, categoryId: 'k1', splits: [{ categoryId: 'k1', amount: 70 }, { categoryId: 'k2', amount: 30 }],
    }));
  });
  it('converts percentages before sending', () => {
    const input = props();
    render(<TransactionForm {...input} />);
    openSplit('100.01');
    choose(pickers()[1], 'Limpieza');
    fireEvent.click(screen.getByRole('button', { name: '%' }));
    fireEvent.change(amounts()[0], { target: { value: '33.33' } });
    fireEvent.submit(form());
    expect(input.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ splits: [{ categoryId: 'k1', amount: 33.33 }, { categoryId: 'k2', amount: 66.68 }] }));
  });
  it('omits splits for a single category (unchanged payload)', () => {
    const input = props();
    render(<TransactionForm {...input} />);
    fireEvent.change(screen.getByLabelText('Importe'), { target: { value: '50' } });
    choose(/Elige una categoría/, 'Comida');
    fireEvent.submit(form());
    const sent = vi.mocked(input.onSubmit).mock.calls[0][0];
    expect(sent).toMatchObject({ nature: 'EXPENSE', amount: 50, categoryId: 'k1' });
    expect('splits' in sent).toBe(false);
  });
  it('omits splits after returning to a single category', () => {
    const input = props();
    render(<TransactionForm {...input} />);
    openSplit();
    fireEvent.click(screen.getByRole('button', { name: 'Usar una sola categoría' }));
    fireEvent.submit(form());
    expect('splits' in vi.mocked(input.onSubmit).mock.calls[0][0]).toBe(false);
  });
  it('keeps the income form without any split field', () => {
    const input = props({ nature: 'INCOME', categories: [{ id: 'i1', name: 'Sueldo', nature: 'INCOME', status: 'ACTIVE' }] });
    render(<TransactionForm {...input} />);
    fireEvent.change(screen.getByLabelText('Importe'), { target: { value: '500' } });
    choose(/Elige una categoría/, 'Sueldo');
    fireEvent.submit(form());
    const sent = vi.mocked(input.onSubmit).mock.calls[0][0];
    expect(sent).toMatchObject({ nature: 'INCOME', amount: 500, categoryId: 'i1' });
    expect('splits' in sent).toBe(false);
  });
});

describe('editing (S9 C2)', () => {
  const split: Transaction = {
    id: 't1', nature: 'EXPENSE', amount: 100, currency: 'PEN', categoryId: 'k1', economicDate: '2026-06-03', paymentMethodKind: null, instrumentId: null,
    cycleClosingDate: null, description: null, merchant: 'Plaza Vea', essentiality: null, mood: null, incomeType: null, incomeSource: null, incomeFrequency: null,
    paymentDueId: null, status: 'ACTIVE', voidReason: null, registeredAt: '2026-06-03T12:00:00Z', updatedAt: null,
    splits: [{ categoryId: 'k1', categoryName: 'Comida', amount: 70 }, { categoryId: 'k2', categoryName: 'Limpieza', amount: 30 }],
  };
  it('prefills the editor from the splits and sends the edited ones', () => {
    const input = props({ initial: split });
    render(<TransactionForm {...input} />);
    expect(screen.getByText('Categorías · 2 de 5')).toBeVisible();
    expect(amounts().map((field) => field.value)).toEqual(['70.00', '30.00']);
    expect(within(pickers()[1]).getByText('Limpieza')).toBeVisible();
    expect(screen.queryByText('Se completa con el saldo')).not.toBeInTheDocument();
    expect(summary()).not.toHaveTextContent('la última parte completa el saldo');
    fireEvent.change(amounts()[0], { target: { value: '60' } });
    expect(summary()).toHaveTextContent('Faltan S/ 10.00');
    fireEvent.change(amounts()[1], { target: { value: '40' } });
    expect(summary()).toHaveTextContent('Asignado S/ 100.00 de S/ 100.00');
    fireEvent.submit(form());
    expect(input.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ splits: [{ categoryId: 'k1', amount: 60 }, { categoryId: 'k2', amount: 40 }] }));
  });
  it('shows the single picker for a movement without splits and sends no splits', () => {
    const input = props({ initial: { ...split, splits: [] } });
    render(<TransactionForm {...input} />);
    expect(screen.queryByText(/Categorías · /)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Categoría/ })).toHaveTextContent('Comida');
    fireEvent.submit(form());
    expect('splits' in vi.mocked(input.onSubmit).mock.calls[0][0]).toBe(false);
  });
  it('edits a movement without the splits field at all (previous API shape)', () => {
    const { splits: _splits, ...legacy } = split;
    void _splits;
    const input = props({ initial: legacy });
    render(<TransactionForm {...input} />);
    expect(screen.queryByText(/Categorías · /)).not.toBeInTheDocument();
  });
});

describe('layout and details vs Figma', () => {
  it('uses the add icon for the entry link', () => {
    render(<TransactionForm {...props()} />);
    const link = screen.getByRole('button', { name: 'Dividir en varias categorías' });
    expect(within(link).getByText('add')).toBeInTheDocument();
    expect(within(link).queryByText('call_split')).not.toBeInTheDocument();
  });
  it('keeps every part on one line: the picker truncates and carries the full name', () => {
    render(<TransactionForm {...props()} />);
    expect(screen.getByRole('button', { name: /^Categoría Elige/ }).getAttribute('title')).toBeNull();
    openSplit();
    const picker = pickers()[0];
    expect(within(picker).getByText('Comida')).toHaveClass('truncate');
    expect(picker).toHaveAttribute('title', 'Comida');
    expect(picker).toHaveAccessibleName('Categoría 1 Comida');
  });
  it('spans both form columns on desktop with the parts in a two-column grid', () => {
    render(<TransactionForm {...props()} />);
    openSplit();
    const editor = screen.getByTestId('split-editor');
    expect(editor).toHaveClass('lg:col-span-2');
    expect(screen.getByTestId('split-parts')).toHaveClass('grid', 'lg:grid-cols-2');
  });
  it('shares one footer row between the actions and the summary', () => {
    render(<TransactionForm {...props()} />);
    openSplit();
    const footer = screen.getByTestId('split-footer');
    expect(within(footer).getByRole('button', { name: 'Agregar categoría' })).toBeVisible();
    expect(within(footer).getByRole('button', { name: 'Usar una sola categoría' })).toBeVisible();
    expect(within(footer).getByRole('status')).toBeVisible();
  });
  it('shows the excess message on its own short line and marks the field invalid', () => {
    render(<TransactionForm {...props()} />);
    openSplit();
    fireEvent.change(amounts()[0], { target: { value: '70' } });
    fireEvent.change(amounts()[1], { target: { value: '40' } });
    expect(screen.getByRole('alert')).toHaveTextContent('La suma supera el importe');
    expect(amounts()[1]).toHaveAttribute('aria-invalid', 'true');
  });
  it('does not offer to split an expense that settles a fixed payment (S3)', () => {
    const base: Transaction = {
      id: 't1', nature: 'EXPENSE', amount: 100, currency: 'PEN', categoryId: 'k1', economicDate: '2026-06-03', paymentMethodKind: null, instrumentId: null,
      cycleClosingDate: null, description: null, merchant: null, essentiality: null, mood: null, incomeType: null, incomeSource: null, incomeFrequency: null,
      paymentDueId: 'due-1', status: 'ACTIVE', voidReason: null, registeredAt: '2026-06-03T12:00:00Z', updatedAt: null, splits: [],
    };
    const { rerender } = render(<TransactionForm {...props({ initial: base })} />);
    expect(screen.queryByRole('button', { name: 'Dividir en varias categorías' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Categoría/ })).toHaveTextContent('Comida');
    rerender(<TransactionForm {...props({ initial: { ...base, paymentDueId: null } })} />);
    expect(screen.getByRole('button', { name: 'Dividir en varias categorías' })).toBeVisible();
  });
});
