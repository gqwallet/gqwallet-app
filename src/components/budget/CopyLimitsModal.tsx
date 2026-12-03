/**
 * Dialog to copy the limits of the visible currency from another month without overwriting (13.3, 13.7 to 13.9).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { BreakdownRow, Button, Callout, Modal, MonthPickerPanel, Spinner } from '@/components/ui';

/** Counts shown before copying. */
export interface CopyCounts {
  /** Limits in the source month. */
  source: number;
  /** Limits already in the target month. */
  existing: number;
  /** Limits that will be created. */
  toCreate: number;
}

/** Props of {@link CopyLimitsModal}. */
export interface CopyLimitsModalProps {
  /** Whether the dialog is open. */
  isOpen: boolean;
  /** Selected source month `YYYY-MM`. */
  source: string;
  /** Target month `YYYY-MM`. */
  targetPeriod: string;
  /** Target month label, e.g. `Diciembre 2026`. */
  targetLabel: string;
  /** Currency label, e.g. `PEN · Soles`. */
  currencyLabel: string;
  /** Lowercase name of a month key, e.g. `mayo`, optionally with the year. */
  monthName: (period: string, withYear?: boolean) => string;
  /** Counts of the source month in the visible currency, `null` while loading or failed. */
  counts: CopyCounts | null;
  /** Whether the counts are loading. */
  isPreviewLoading: boolean;
  /** Whether calculating the counts failed. */
  hasPreviewError: boolean;
  /** Repeats the calculation. */
  onRetry: () => void;
  /** Message of the last copy failure, or `null`. */
  copyError: string | null;
  /** Whether the copy is running. */
  isSaving: boolean;
  /** Called with the chosen source month. */
  onSourceChange: (period: string) => void;
  /** Called to copy from the selected source. */
  onCopy: () => void;
  /** Called to close. */
  onClose: () => void;
}

function currencyNoun(currencyLabel: string): string {
  return currencyLabel.includes('Dólares') ? 'dólares' : 'soles';
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Renders the source month, the counts, the reason when nothing can be copied and the copy action.
 *
 * @example
 * ```tsx
 * <CopyLimitsModal isOpen source="2026-11" targetPeriod="2026-12" targetLabel="Diciembre 2026" currencyLabel="PEN · Soles" monthName={name} counts={counts} isPreviewLoading={false} hasPreviewError={false} onRetry={retry} copyError={null} isSaving={false} onSourceChange={setSource} onCopy={copy} onClose={close} />
 * ```
 */
export function CopyLimitsModal({
  isOpen, source, targetPeriod, targetLabel, currencyLabel, monthName, counts, isPreviewLoading, hasPreviewError, onRetry, copyError, isSaving, onSourceChange, onCopy, onClose,
}: CopyLimitsModalProps) {
  const target = monthName(targetPeriod);
  const sourceName = monthName(source);
  const noun = currencyNoun(currencyLabel);
  const isSameMonth = source === targetPeriod;
  let nothingToCopy: string | null = null;
  if (isSameMonth) nothingToCopy = `Elige un mes de origen distinto de ${target}.`;
  else if (counts && counts.toCreate === 0) {
    nothingToCopy = counts.source === 0
      ? `${capitalize(sourceName)} no tiene límites en ${noun}. Elige otro mes de origen.`
      : `Los ${counts.source} límites de ${sourceName} en ${noun} ya existen en ${target}. Para cambiar uno, edítalo desde la tabla.`;
  }
  const canCopy = counts !== null && counts.toCreate > 0 && !isSameMonth;
  return (
    <Modal
      isOpen={isOpen}
      isInlineForm
      icon="content_copy"
      title={`Copiar límites a ${targetLabel.toLowerCase()}`}
      description={`${currencyLabel}. Solo creamos los límites que aún no existen en ${target}.`}
      onClose={onClose}
      footer={
        <>
          <Button label="Cancelar" variant="secondary" className="flex-1 lg:flex-none" onClick={onClose} />
          {hasPreviewError ? (
            <Button label="Reintentar" className="flex-1 lg:flex-none" onClick={onRetry} />
          ) : (
            <Button label="Copiar límites" icon="content_copy" className="flex-1 lg:flex-none" isLoading={isSaving} disabled={!canCopy} onClick={onCopy} />
          )}
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-label text-content-secondary">Copiar desde · {monthName(source, true)}</span>
        <MonthPickerPanel value={source} onChange={onSourceChange} />
      </div>
      {isPreviewLoading && !hasPreviewError && <Spinner />}
      {counts && !isSameMonth && (
        <div>
          <BreakdownRow label={`Límites en ${sourceName}`} value={String(counts.source)} />
          <BreakdownRow label={`Ya definidos en ${target}`} value={`${counts.existing} · se conservan`} />
          <BreakdownRow label={`Se crearán en ${target}`} value={String(counts.toCreate)} tone="total" />
        </div>
      )}
      {hasPreviewError && <Callout tone="danger" title="No pudimos calcular la copia" text="Revisa tu conexión e inténtalo otra vez. Tus límites no cambiaron." />}
      {!hasPreviewError && nothingToCopy && <Callout tone="warning" title="Nada por copiar" text={nothingToCopy} />}
      {copyError && <Callout tone="danger" text={copyError} />}
    </Modal>
  );
}
