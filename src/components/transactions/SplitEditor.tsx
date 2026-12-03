/**
 * Editor of the parts of a split expense: category and amount per part, S/ | % mode and live balance (07.8 to 07.11, 08.3).
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Button, Chip, IconButton, PickerField, TextField } from '@/components/ui';
import { cn } from '@/utils/cn';
import { MAX_SPLIT_PARTS, MIN_SPLIT_PARTS, type SplitMode } from '@/utils/splits';

/** View of one part of {@link SplitEditor}. */
export interface SplitEditorPart {
  /** Name of the chosen category, `null` when none. */
  categoryName: string | null;
  /** Error of the category. */
  categoryError?: string;
  /** Typed (or auto-completed) amount or percentage. */
  value: string;
  /** Error of the amount. */
  amountError?: string;
  /** Helper under the amount. */
  helper?: string;
}

/** Props of {@link SplitEditor}. */
export interface SplitEditorProps {
  /** Parts in order. */
  parts: SplitEditorPart[];
  /** Unit of the amounts. */
  mode: SplitMode;
  /** Currency symbol shown in the `S/` segment. */
  symbol: string;
  /** Balance line: label, text and tone. */
  summary: { text: string; isValid: boolean };
  /** Opens the category picker of a part. */
  onPickCategory: (index: number) => void;
  /** Changes the amount of a part. */
  onChangeValue: (index: number, value: string) => void;
  /** Removes a part. */
  onRemove: (index: number) => void;
  /** Adds a part. */
  onAdd: () => void;
  /** Changes the unit. */
  onModeChange: (mode: SplitMode) => void;
  /** Goes back to a single category. */
  onSingle: () => void;
}

/**
 * Renders 2 to 5 category parts with their balance against the expense amount.
 *
 * @example
 * ```tsx
 * <SplitEditor parts={parts} mode="AMOUNT" symbol="S/" summary={summary} onPickCategory={pick} onChangeValue={change} onRemove={remove} onAdd={add} onModeChange={setMode} onSingle={single} />
 * ```
 */
export function SplitEditor({ parts, mode, symbol, summary, onPickCategory, onChangeValue, onRemove, onAdd, onModeChange, onSingle }: SplitEditorProps) {
  const [label, ...rest] = summary.text.split(/ (.*)/s);
  return (
    <div data-testid="split-editor" className="flex flex-col gap-3 lg:col-span-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-label text-content-secondary">{`Categorías · ${parts.length} de ${MAX_SPLIT_PARTS}`}</span>
        <div role="group" aria-label="Unidad del reparto" className="flex w-fit shrink-0 gap-1 rounded-full border border-line-subtle bg-surface-card p-1">
          <Chip label={symbol} ariaLabel={symbol} isSegment isSelected={mode === 'AMOUNT'} onClick={() => onModeChange('AMOUNT')} />
          <Chip label="%" ariaLabel="%" isSegment isSelected={mode === 'PERCENT'} onClick={() => onModeChange('PERCENT')} />
        </div>
      </div>
      <div data-testid="split-parts" className="grid gap-x-6 gap-y-2 lg:grid-cols-2">
        {parts.map((part, index) => (
          <div key={index} className="grid grid-cols-[minmax(0,1fr)_96px_40px] items-start gap-x-2">
            <PickerField label={`Categoría ${index + 1}`} valueText={part.categoryName} placeholder="Elige una categoría" error={part.categoryError} hasTitle onOpen={() => onPickCategory(index)} />
            <TextField
              label={mode === 'PERCENT' ? '%' : 'Monto'}
              inputMode="decimal"
              placeholder={mode === 'PERCENT' ? '0' : '0.00'}
              value={part.value}
              onChange={(value) => onChangeValue(index, value)}
              isInvalid={Boolean(part.amountError)}
              helper={part.helper}
            />
            <IconButton icon="close" label={`Quitar categoría ${index + 1}`} className="mt-[26px]" disabled={parts.length <= MIN_SPLIT_PARTS} onClick={() => onRemove(index)} />
            {part.amountError && <p role="alert" className="col-span-3 text-right text-caption text-danger">{part.amountError}</p>}
          </div>
        ))}
      </div>
      <div data-testid="split-footer" className="flex flex-col gap-1 lg:flex-row-reverse lg:items-center lg:justify-between lg:gap-4">
        <div role="status" className="flex flex-wrap items-baseline justify-between gap-x-2 text-body lg:justify-end">
          <span className="text-content-secondary">{label}</span>{' '}
          <span className={cn('text-right text-label', summary.isValid ? 'text-secondary' : 'text-danger')}>{rest.join(' ')}</span>
        </div>
        <div className="-mx-1 flex flex-wrap items-center">
          {parts.length < MAX_SPLIT_PARTS && <Button label="Agregar categoría" icon="add" variant="ghost" onClick={onAdd} />}
          <Button label="Usar una sola categoría" icon="close" variant="ghost" onClick={onSingle} />
        </div>
      </div>
    </div>
  );
}
