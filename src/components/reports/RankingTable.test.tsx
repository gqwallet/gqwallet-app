/**
 * Tests of selectable ranking rows (S5, S11).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { RankingTable } from '@/components/reports/RankingTable';

const slices = [
  { label: 'Alquiler', key: 'cat-1', amount: 9500, share: 21.8 },
  { label: 'Sin comercio', key: null, amount: 100, share: 0.2 },
];

it('makes keyed rows accessible buttons that open their detail by click, Enter and Space', async () => {
  const onSelect = vi.fn();
  render(<RankingTable title="Top 10 categorías" labelHeader="Categoría" amountHeader="Gasto" slices={slices} onSelect={onSelect} />);
  const button = screen.getByRole('button', { name: 'Ver movimientos de Alquiler' });
  await userEvent.click(button);
  expect(onSelect).toHaveBeenLastCalledWith(slices[0]);
  button.focus();
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard(' ');
  expect(onSelect).toHaveBeenCalledTimes(3);
  await userEvent.click(screen.getByText('9,500.00'));
  expect(onSelect).toHaveBeenCalledTimes(4);
  expect(onSelect).toHaveBeenCalledWith(slices[0]);
});

it('leaves slices without a key as plain rows', () => {
  render(<RankingTable title="Top 10 comercios" labelHeader="Comercio" amountHeader="Gasto" slices={slices} onSelect={vi.fn()} />);
  expect(screen.queryByRole('button', { name: /Sin comercio/ })).not.toBeInTheDocument();
  expect(screen.getByText('Sin comercio')).toBeVisible();
});

it('shows the mobile and desktop row hints from Figma when rows are selectable', () => {
  render(<RankingTable title="Top 10 categorías" labelHeader="Categoría" amountHeader="Gasto" slices={slices} onSelect={vi.fn()} />);
  expect(screen.getByText('Toca una fila para ver sus movimientos. Desliza para ver todas las columnas.')).toBeInTheDocument();
  expect(screen.getByText('Haz clic en una fila para ver sus movimientos.')).toBeInTheDocument();
});

it('keeps the previous plain table and hint without onSelect', () => {
  render(<RankingTable title="Top 10 categorías" labelHeader="Categoría" amountHeader="Gasto" slices={slices} />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.getByText('Desliza la tabla para ver todas las columnas.')).toBeInTheDocument();
  expect(screen.getByText('Alquiler')).toBeVisible();
});
