/**
 * Tests of the copy limits dialog states (S1, S2, S4, S11; Figma 13.7 to 13.9).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CopyLimitsModal, type CopyLimitsModalProps } from '@/components/budget/CopyLimitsModal';

const name = (period: string, withYear = false) => ({ '2026-11': 'noviembre', '2026-12': 'diciembre', '2026-10': 'octubre' }[period] + (withYear ? ' 2026' : ''));

function setup(overrides: Partial<CopyLimitsModalProps> = {}) {
  const props: CopyLimitsModalProps = {
    isOpen: true, source: '2026-11', targetPeriod: '2026-12', targetLabel: 'Diciembre 2026', currencyLabel: 'PEN · Soles', monthName: name,
    counts: { source: 9, existing: 0, toCreate: 9 }, isPreviewLoading: false, hasPreviewError: false, onRetry: vi.fn(),
    copyError: null, isSaving: false, onSourceChange: vi.fn(), onCopy: vi.fn(), onClose: vi.fn(), ...overrides,
  };
  render(<CopyLimitsModal {...props} />);
  return props;
}

describe('CopyLimitsModal', () => {
  it('uses the approved title and description and drops the disabled Hacia and Moneda selects (S11)', () => {
    setup();
    const dialog = screen.getByRole('dialog', { name: 'Copiar límites a diciembre 2026' });
    expect(within(dialog).getByText('PEN · Soles. Solo creamos los límites que aún no existen en diciembre.')).toBeVisible();
    expect(within(dialog).queryByLabelText('Hacia')).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Moneda')).not.toBeInTheDocument();
    expect(within(dialog).getByText('Copiar desde · noviembre 2026')).toBeVisible();
    expect(within(dialog).getByText('Límites en noviembre').parentElement).toHaveTextContent('9');
    expect(within(dialog).getByText('Se crearán en diciembre').parentElement).toHaveTextContent('9');
  });

  it('copies from the current source when there is something to create (S1)', async () => {
    const props = setup();
    const button = screen.getByRole('button', { name: 'Copiar límites' });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(props.onCopy).toHaveBeenCalledTimes(1);
  });

  it('lets the user pick another source month', async () => {
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: /Octubre 2026/ }));
    expect(props.onSourceChange).toHaveBeenCalledWith('2026-10');
  });

  it('explains "Nada por copiar" when every source limit already exists (S2)', () => {
    setup({ counts: { source: 9, existing: 9, toCreate: 0 } });
    expect(screen.getByText('Nada por copiar')).toBeVisible();
    expect(screen.getByText('Los 9 límites de noviembre en soles ya existen en diciembre. Para cambiar uno, edítalo desde la tabla.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copiar límites' })).toBeDisabled();
  });

  it('says the source month has no limits in that currency (S2)', () => {
    setup({ counts: { source: 0, existing: 0, toCreate: 0 }, currencyLabel: 'USD · Dólares' });
    expect(screen.getByText('Nada por copiar')).toBeVisible();
    expect(screen.getByText('Noviembre no tiene límites en dólares. Elige otro mes de origen.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copiar límites' })).toBeDisabled();
  });

  it('asks for a different source when it equals the target month (S2)', () => {
    setup({ source: '2026-12', counts: { source: 3, existing: 3, toCreate: 0 } });
    expect(screen.getByText('Elige un mes de origen distinto de diciembre.')).toBeVisible();
  });

  it('shows the preview error with Reintentar and no silent failure (S2)', async () => {
    const props = setup({ counts: null, hasPreviewError: true });
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('No pudimos calcular la copia');
    expect(alert).toHaveTextContent('Revisa tu conexión e inténtalo otra vez. Tus límites no cambiaron.');
    expect(screen.queryByRole('button', { name: 'Copiar límites' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the copy (POST) error inside the modal and keeps the copy button available (S2)', () => {
    setup({ copyError: 'No pudimos copiar los límites. Inténtalo de nuevo.' });
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos copiar los límites. Inténtalo de nuevo.');
    expect(screen.getByRole('button', { name: 'Copiar límites' })).toBeEnabled();
  });

  it('keeps the button disabled while the counts load', () => {
    setup({ counts: null, isPreviewLoading: true });
    expect(screen.getByRole('button', { name: 'Copiar límites' })).toBeDisabled();
  });

  it('renders nothing when closed', () => {
    setup({ isOpen: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
