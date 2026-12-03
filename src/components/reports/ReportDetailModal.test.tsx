/**
 * Tests of the report drill-down dialog (S5, S11; Figma 16.3 and 16.4).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { shortAmount, ReportDetailModal, type ReportDetailModalProps } from '@/components/reports/ReportDetailModal';

function setup(overrides: Partial<ReportDetailModalProps> = {}) {
  const props: ReportDetailModalProps = {
    isOpen: true, title: 'Alquiler', description: 'Categoría · Gastos de 2026 en soles', currency: 'PEN', shareNoun: 'gasto',
    detail: { currency: 'PEN', label: 'Alquiler', total: 9500, transactions: 5, average: 1900, share: 21.8, monthly: [{ label: '2026-01', amount: 1900, share: 20 }, { label: '2026-06', amount: 0, share: 0 }] },
    isLoading: false, hasError: false, onRetry: vi.fn(),
    rows: [{ id: 't1', title: 'Alquiler', detail: 'Inmobiliaria Lima · BCP Débito · 01 may.', icon: 'home', amount: 1900, currency: 'PEN', isIncome: false }],
    hasMoreRows: false, isLoadingMore: false, hasRowsError: false, onLoadMore: vi.fn(), onSelectRow: vi.fn(), onOpenMovements: vi.fn(), onClose: vi.fn(), ...overrides,
  };
  render(<ReportDetailModal {...props} />);
  return props;
}

describe('shortAmount', () => {
  it('shortens thousands and rounds smaller amounts', () => {
    expect(shortAmount(1485.22)).toBe('1.5k');
    expect(shortAmount(378.4)).toBe('378');
    expect(shortAmount(0)).toBe('0');
  });
});

describe('ReportDetailModal', () => {
  it('shows total, share, count, average, monthly bars and movements', () => {
    setup();
    const dialog = screen.getByRole('dialog', { name: 'Alquiler' });
    expect(within(dialog).getByText('Categoría · Gastos de 2026 en soles')).toBeVisible();
    expect(within(dialog).getByText('Total', { selector: 'span' }).closest('[data-stat-card]')).toHaveTextContent('S/ 9,500.00');
    expect(within(dialog).getByText('Total', { selector: 'span' }).closest('[data-stat-card]')).toHaveTextContent('21.8 % del gasto');
    expect(within(dialog).getByText('Movimientos', { selector: 'span' }).closest('[data-stat-card]')).toHaveTextContent('Promedio S/ 1,900.00');
    expect(within(dialog).getByRole('figure', { name: 'Por mes' })).toBeVisible();
    expect(within(dialog).getByText('Por mes (S/)')).toBeVisible();
    expect(within(dialog).getByText('Movimientos · 5')).toBeVisible();
    expect(within(dialog).getByRole('button', { name: /Alquiler.*Inmobiliaria Lima · BCP Débito · 01 may\..*−S\/ 1,900\.00/ })).toBeVisible();
  });

  it('keeps the monthly chart from shrinking inside the scrollable body', () => {
    setup();
    expect(screen.getByTestId('report-detail-trend')).toHaveClass('shrink-0');
  });

  it('uses income wording and the dollar caption', () => {
    setup({ shareNoun: 'ingreso', currency: 'USD', detail: { currency: 'USD', label: 'Sueldo', total: 10, transactions: 1, average: 10, share: 100, monthly: [] }, rows: [] });
    expect(screen.getByText('100.0 % del ingreso')).toBeVisible();
    expect(screen.getByText('Por mes (US$)')).toBeVisible();
  });

  it('selects a movement, loads more, opens Movimientos and closes', async () => {
    const props = setup({ hasMoreRows: true });
    await userEvent.click(screen.getByRole('button', { name: /Inmobiliaria Lima/ }));
    expect(props.onSelectRow).toHaveBeenCalledWith('t1');
    await userEvent.click(screen.getByRole('button', { name: 'Cargar más' }));
    expect(props.onLoadMore).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Ver en Movimientos' }));
    expect(props.onOpenMovements).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getAllByRole('button', { name: 'Cerrar' }).at(-1)!);
    expect(props.onClose).toHaveBeenCalled();
  });

  it('shows a retryable error when the detail fails and a loading state', async () => {
    const props = setup({ detail: null, hasError: true });
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar el detalle');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the movements error with retry via load more', async () => {
    const props = setup({ hasRowsError: true, rows: [] });
    expect(screen.getByText('No pudimos cargar los movimientos.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(props.onLoadMore).toHaveBeenCalledTimes(1);
  });
});

describe('ReportDetailModal split portions (S5)', () => {
  it('shows the Dividido badge only on split rows', () => {
    setup({ rows: [
      { id: 't1', title: 'Comida', detail: 'Plaza Vea · BCP Débito · 03 jun. · Parte de S/ 100.00', icon: 'restaurant', amount: 70, currency: 'PEN', isIncome: false, isSplit: true },
      { id: 't2', title: 'Comida', detail: 'Tambo · 02 jun.', icon: 'restaurant', amount: 45.9, currency: 'PEN', isIncome: false },
    ] });
    expect(screen.getAllByText('Dividido')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Parte de S\/ 100\.00.*Dividido.*−S\/ 70\.00/ })).toBeVisible();
  });
});
