/**
 * Expense or income form (07, 07.1, 07.2, 07.3, 08): amount, currency, category, date, means,
 * merchant, description and optional dimensions.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Callout, Card, ChipGroup, PickerField, SelectField, TextField, TimeField } from '@/components/ui';
import { InformationButton } from '@/components/ui/InformationButton';
import { CategoryPickerModal } from '@/components/transactions/CategoryPickerModal';
import { SplitEditor, type SplitEditorPart } from '@/components/transactions/SplitEditor';
import type { Account } from '@/types/account';
import type { Currency } from '@/types/api';
import type { Card as CreditCard } from '@/types/card';
import type {
  Category, Essentiality, IncomeFrequency, IncomeSource, IncomeType, Mood, PaymentMethodKind, RegisterTransactionFormInput, Transaction, TransactionNature,
} from '@/types/transaction';
import { currencySymbol, formatAmount, formatMoney } from '@/utils/format';
import { CURRENCY_OPTIONS, ESSENTIALITY_LABEL, INCOME_FREQUENCY_LABEL, INCOME_SOURCE_LABEL, INCOME_TYPE_LABEL, MOOD_LABEL, toOptions } from '@/utils/options';
import { hasTwoDecimalsAtMost, parseAmount } from '@/utils/parse';
import { limaPurchaseTime } from '@/utils/limaTime';
import { isBillingClosingDate } from '@/utils/billingClosingDate';
import { MIN_DATE } from '@/utils/dateLimits';
import { computeSplit, convertSplit, MAX_SPLIT_PARTS, MIN_SPLIT_PARTS, type SplitMode, type SplitRow } from '@/utils/splits';

const DESCRIPTION_MAX = 120;
const NONE = 'NONE';

/** Props of {@link TransactionForm}. */
export interface TransactionFormProps {
  /** Form element id, so external buttons can submit it. */
  id: string;
  /** Income or expense. */
  nature: TransactionNature;
  /** Categories of the nature. */
  categories: Category[];
  /** Active accounts. */
  accounts: Account[];
  /** Cards. */
  cards: CreditCard[];
  /** Main currency of the user. */
  defaultCurrency: Currency;
  /** Today as ISO date. */
  today: string;
  /** Movement to edit. */
  initial?: Transaction | null;
  /** Server error shown at the top. */
  serverError?: string | null;
  /** Called with valid values. */
  onSubmit: (input: RegisterTransactionFormInput) => void;
  /** Suggests merchants for a prefix. */
  onSuggestMerchants: (prefix: string) => Promise<string[]>;
  /** Opens the categories page. */
  onManageCategories: () => void;
}

interface Errors {
  amount?: string;
  categoryId?: string;
  description?: string;
  /** Category error of each split part. */
  splitCategories?: (string | undefined)[];
  /** Amount error of each split part. */
  splitAmounts?: (string | undefined)[];
  /** The parts do not add up to the amount. */
  splitSum?: boolean;
}

/**
 * Renders the movement form and validates it before calling `onSubmit`.
 *
 * @example
 * ```tsx
 * <TransactionForm id="tx" nature="EXPENSE" categories={cats} accounts={accounts} cards={cards} defaultCurrency="PEN" today={today} onSubmit={save} onSuggestMerchants={suggest} onManageCategories={manage} />
 * ```
 */
export function TransactionForm(props: TransactionFormProps) {
  const { id, nature, categories, accounts, cards, defaultCurrency, today, initial, serverError, onSubmit, onSuggestMerchants, onManageCategories } = props;
  const isExpense = nature === 'EXPENSE';
  const [amount, setAmount] = useState(initial ? formatAmount(initial.amount) : '');
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? defaultCurrency);
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [date, setDate] = useState(initial?.economicDate ?? today);
  const [instrument, setInstrument] = useState(initial?.instrumentId ? `${initial.paymentMethodKind}:${initial.instrumentId}` : '');
  const [merchant, setMerchant] = useState(initial?.merchant ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [essentiality, setEssentiality] = useState<Essentiality>(initial?.essentiality ?? 'UNKNOWN');
  const [mood, setMood] = useState<Mood | null>(initial?.mood ?? null);
  const [incomeType, setIncomeType] = useState<IncomeType | null>(initial?.incomeType ?? null);
  const [incomeSource, setIncomeSource] = useState<IncomeSource | null>(initial?.incomeSource ?? null);
  const [incomeFrequency, setIncomeFrequency] = useState<IncomeFrequency | null>(initial?.incomeFrequency ?? null);
  const [errors, setErrors] = useState<Errors>({});
  const [pickerTarget, setPickerTarget] = useState<'single' | number | null>(null);
  const [splitMode, setSplitMode] = useState<SplitMode>('AMOUNT');
  const [splitRows, setSplitRows] = useState<SplitRow[] | null>(() => {
    const parts = initial?.nature === 'EXPENSE' ? initial.splits ?? [] : [];
    return parts.length >= MIN_SPLIT_PARTS ? parts.map((part) => ({ categoryId: part.categoryId, value: part.amount.toFixed(2), edited: true })) : null;
  });
  const [suggestion, setSuggestion] = useState<string | null>(null);

  const instrumentOptions = useMemo(() => {
    const ofCurrency = accounts.filter((account) => account.currency === currency).map((account) => ({ value: `ACCOUNT:${account.id}`, label: `${account.alias} · ${account.currency}` }));
    const cardOptions = isExpense ? cards.filter((card) => card.currency === currency).map((card) => ({ value: `CARD:${card.id}`, label: `${card.name} · ${card.currency}` })) : [];
    return [...ofCurrency, ...cardOptions];
  }, [accounts, cards, currency, isExpense]);
  const selectedCard = isExpense ? cards.find((card) => instrument === `CARD:${card.id}` && card.currency === currency) : undefined;
  const showPurchaseTime = Boolean(selectedCard?.billingCutoffTime && isBillingClosingDate(date, selectedCard.billingDate));
  const [purchaseTime, setPurchaseTime] = useState('');
  useEffect(() => {
    setPurchaseTime(showPurchaseTime ? limaPurchaseTime(date) : '');
  }, [date, instrument, showPurchaseTime]);
  const hasInstruments = accounts.length + (isExpense ? cards.length : 0) > 0;

  useEffect(() => {
    if (!instrument && instrumentOptions.length > 0 && !initial) setInstrument(instrumentOptions[0].value);
    if (instrument && instrument !== NONE && !instrumentOptions.some((option) => option.value === instrument)) setInstrument(instrumentOptions[0]?.value ?? '');
  }, [instrumentOptions, instrument, initial]);

  useEffect(() => {
    if (!isExpense || merchant.trim().length < 2) {
      setSuggestion(null);
      return undefined;
    }
    let isCurrent = true;
    const timer = setTimeout(() => {
      void onSuggestMerchants(merchant.trim()).then((names) => {
        if (!isCurrent) return;
        const match = names.find((name) => name.toLowerCase() !== merchant.trim().toLowerCase());
        setSuggestion(match ?? null);
      });
    }, 250);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [merchant, isExpense, onSuggestMerchants]);

  const categoryName = categories.find((category) => category.id === categoryId)?.name ?? null;
  const nameOf = (id: string) => categories.find((category) => category.id === id)?.name ?? null;
  const parsedAmount = parseAmount(amount);
  const total = parsedAmount !== null && parsedAmount > 0 && hasTwoDecimalsAtMost(parsedAmount) ? parsedAmount : null;
  const rows = isExpense ? splitRows : null;
  const split = rows ? computeSplit(rows, splitMode, total) : null;
  const isPercent = splitMode === 'PERCENT';

  const startSplit = () => setSplitRows([{ categoryId, value: '', edited: false }, { categoryId: '', value: '', edited: false }]);
  const useSingle = () => {
    if (rows) setCategoryId(rows[0].categoryId);
    setSplitRows(null);
    setSplitMode('AMOUNT');
  };
  const changeValue = (index: number, value: string) =>
    setSplitRows((current) => current && current.map((row, at) => (at === index ? { ...row, value, edited: at === current.length - 1 ? value !== '' : row.edited } : row)));
  const addPart = () =>
    setSplitRows((current) => {
      if (!current || !split || current.length >= MAX_SPLIT_PARTS) return current;
      const frozen = current.map((row, at) => (at === current.length - 1 ? { ...row, value: split.values[at], edited: true } : row));
      return [...frozen, { categoryId: '', value: '', edited: false }];
    });
  const removePart = (index: number) =>
    setSplitRows((current) => (current && current.length > MIN_SPLIT_PARTS ? current.filter((_, at) => at !== index) : current));
  const changeMode = (next: SplitMode) => {
    if (next === splitMode || !split || !rows) return;
    setSplitRows(convertSplit(rows.map((row, at) => ({ ...row, value: split.values[at] })), splitMode, next, total));
    setSplitMode(next);
  };
  const pickCategory = (id: string) => {
    if (pickerTarget === 'single' || pickerTarget === null) setCategoryId(id);
    else setSplitRows((current) => current && current.map((row, at) => (at === pickerTarget ? { ...row, categoryId: id } : row)));
  };
  const isOver = split !== null && split.difference < 0;
  const parts: SplitEditorPart[] = rows && split ? rows.map((row, index) => {
    const isLast = index === rows.length - 1;
    const amountPart = split.amounts[index];
    return {
      categoryName: nameOf(row.categoryId),
      categoryError: errors.splitCategories?.[index],
      value: split.values[index],
      amountError: errors.splitAmounts?.[index] ?? (isOver && isLast ? 'La suma supera el importe' : undefined),
      helper: isPercent ? (!isLast || amountPart === null ? undefined : `= ${formatMoney(amountPart, currency)}`) : undefined,
    };
  }) : [];
  const summary = (() => {
    if (!split) return { text: '', isValid: true };
    const gap = formatMoney(Math.abs(split.difference), currency);
    if (split.difference < 0) return { text: `Sobran ${gap} por encima del importe`, isValid: false };
    if (split.difference > 0 && total !== null) return { text: `Faltan ${gap}`, isValid: false };
    const hint = split.isExact && rows && !rows[rows.length - 1].edited ? ' · la última parte completa el saldo' : '';
    if (isPercent) return { text: `Asignado ${Number(split.percent.toFixed(2))} % · ${formatMoney(split.allocated, currency)}${hint}`, isValid: split.isExact };
    return { text: `Asignado ${formatMoney(split.allocated, currency)} de ${formatMoney(total ?? 0, currency)}${hint}`, isValid: split.isExact };
  })();
  const word = isExpense ? 'gasto' : 'ingreso';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const value = parseAmount(amount);
    const next: Errors = {};
    if (value === null || value <= 0 || !hasTwoDecimalsAtMost(value)) next.amount = 'Ingresa un importe mayor a cero.';
    const isActive = (id: string) => categories.some((category) => category.id === id && category.status === 'ACTIVE');
    if (!rows && !isActive(categoryId)) next.categoryId = `Elige una categoría de ${word} activa.`;
    if (rows && split) {
      const seen = new Set<string>();
      next.splitCategories = rows.map((row) => {
        const problem = !isActive(row.categoryId) ? `Elige una categoría de ${word} activa.` : seen.has(row.categoryId) ? 'Esta categoría ya está en el reparto.' : undefined;
        seen.add(row.categoryId);
        return problem;
      });
      next.splitAmounts = split.amounts.map((part) => (part === null ? 'Ingresa un monto mayor a cero.' : undefined));
      if (next.splitCategories.every((item) => !item)) delete next.splitCategories;
      if (next.splitAmounts.every((item) => !item)) delete next.splitAmounts;
      if (!next.splitCategories && !next.splitAmounts && !split.isExact && !next.amount) next.splitSum = true;
    }
    if (description.length > DESCRIPTION_MAX) next.description = `La descripción supera los ${DESCRIPTION_MAX} caracteres (${description.length}/${DESCRIPTION_MAX}).`;
    setErrors(next);
    if (Object.keys(next).length > 0 || value === null || (rows && !split?.isExact)) return;
    const splits = rows && split ? rows.map((row, index) => ({ categoryId: row.categoryId, amount: split.amounts[index] as number })) : null;
    const [kind, instrumentId] = instrument && instrument !== NONE ? instrument.split(':') : [null, null];
    onSubmit({
      nature,
      amount: value,
      currency,
      categoryId: splits ? splits[0].categoryId : categoryId,
      economicDate: date,
      paymentMethodKind: kind as PaymentMethodKind | null,
      instrumentId,
      cycleClosingDate: null,
      purchaseTime: showPurchaseTime ? purchaseTime : '',
      description: description.trim() || null,
      merchant: isExpense ? merchant.trim() || null : null,
      essentiality: isExpense ? essentiality : null,
      mood: isExpense ? mood : null,
      incomeType: isExpense ? null : incomeType,
      incomeSource: isExpense ? null : incomeSource,
      incomeFrequency: isExpense ? null : incomeFrequency,
      ...(splits ? { splits } : {}),
    });
  };

  const hasErrors = Object.keys(errors).length > 0;
  return (
    <form id={id} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 lg:gap-6">
      {hasErrors && <Callout tone="danger" title="Revisa los campos marcados" text={`No guardamos el ${word} hasta que los datos sean válidos.`} />}
      {serverError && <Callout tone="danger" text={serverError} />}
      <Card title={`Datos del ${word}`}>
        <div className="grid gap-4 lg:grid-cols-2">
          <TextField label="Importe" inputMode="decimal" placeholder="0.00" value={amount} onChange={setAmount} error={errors.amount} />
          <SelectField
            label="Moneda"
            value={currency}
            options={CURRENCY_OPTIONS}
            onChange={(next) => setCurrency(next as Currency)}
            helper={!initial && isExpense ? 'Por defecto, tu moneda principal.' : undefined}
          />
          {rows ? (
            <SplitEditor
              parts={parts}
              mode={splitMode}
              symbol={currencySymbol(currency)}
              summary={summary}
              onPickCategory={setPickerTarget}
              onChangeValue={changeValue}
              onRemove={removePart}
              onAdd={addPart}
              onModeChange={changeMode}
              onSingle={useSingle}
            />
          ) : (
            <div className="flex flex-col items-start gap-1">
              <PickerField
                label="Categoría"
                valueText={categoryName}
                placeholder="Elige una categoría"
                onOpen={() => setPickerTarget('single')}
                error={errors.categoryId}
                className="self-stretch"
              />
              {isExpense && !initial?.paymentDueId && <Button label="Dividir en varias categorías" icon="add" variant="ghost" onClick={startSplit} />}
            </div>
          )}
          <TextField label="Fecha económica" type="date" min={MIN_DATE} value={date} onChange={setDate} helper={!initial && isExpense ? 'Por defecto, hoy (hora de Lima).' : undefined} />
          {hasInstruments ? (
            <SelectField
              label={isExpense ? 'Medio de pago' : 'Cuenta de destino'}
              value={instrument}
              options={[...instrumentOptions, { value: NONE, label: isExpense ? 'Sin medio de pago' : 'Sin cuenta de destino' }]}
              onChange={setInstrument}
              helper={isExpense ? `Solo se muestran cuentas y tarjetas en ${currency}.` : `Solo se muestran cuentas en ${currency}.`}
            />
          ) : (
            <SelectField label={isExpense ? 'Medio de pago' : 'Cuenta de destino'} value={NONE} options={[{ value: NONE, label: isExpense ? 'Sin medio de pago' : 'Sin cuenta de destino' }]} onChange={setInstrument} disabled />
          )}
          {showPurchaseTime && (
            <TimeField label="Hora del consumo" value={purchaseTime} onChange={setPurchaseTime} helper={`Opcional. Después de las ${selectedCard?.billingCutoffTime} pasa al ciclo siguiente.`} />
          )}
          {isExpense ? (
            <TextField
              label="Comercio"
              placeholder="Opcional · ej. Tambo"
              value={merchant}
              onChange={setMerchant}
              helper={
                suggestion ? (
                  <button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => setMerchant(suggestion)}>
                    Sugerencia: {suggestion} (ya lo usaste antes).
                  </button>
                ) : undefined
              }
            />
          ) : (
            <TextField label="Descripción" placeholder={`Opcional · máximo ${DESCRIPTION_MAX} caracteres`} value={description} onChange={setDescription} error={errors.description} />
          )}
          {isExpense && (
            <TextField
              label="Descripción"
              placeholder={`Opcional · máximo ${DESCRIPTION_MAX} caracteres`}
              value={description}
              onChange={setDescription}
              error={errors.description}
              className="lg:col-span-2"
            />
          )}
        </div>
        {!hasInstruments && (
          <Callout
            tone="warning"
            icon="info"
            className="mt-4"
            title="Aún no tienes cuentas ni tarjetas"
            text={`Puedes guardar este ${word} sin medio de pago. Registra una cuenta o tarjeta para que tus ${word}s se reflejen en sus saldos.`}
          />
        )}
      </Card>
      <Card title="Detalles opcionales">
        <p className="mb-4 text-caption text-content-secondary">
          {isExpense ? 'Si no los completas, el gasto se guarda con esencial «Sin dato» y sin estado de ánimo.' : 'Si no los completas, aparecerán como «Sin dato» en tus reportes.'}
        </p>
        {isExpense ? (
          <div className="flex flex-col gap-4">
            <Dimension label="¿Es un gasto esencial?">
              <ChipGroup label="¿Es un gasto esencial?" options={toOptions(ESSENTIALITY_LABEL)} value={essentiality} onChange={setEssentiality} />
            </Dimension>
            <Dimension label="¿Cómo te sentías?">
              <ChipGroup label="¿Cómo te sentías?" options={toOptions(MOOD_LABEL)} value={mood} onChange={(next) => setMood(next === mood ? null : next)} />
            </Dimension>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <Dimension label="Tipo de ingreso" informationTopic="Tipo de ingreso">
              <ChipGroup label="Tipo de ingreso" options={toOptions(INCOME_TYPE_LABEL)} value={incomeType} onChange={(next) => setIncomeType(next === incomeType ? null : next)} />
            </Dimension>
            <Dimension label="Fuente">
              <ChipGroup label="Fuente" options={toOptions(INCOME_SOURCE_LABEL)} value={incomeSource} onChange={(next) => setIncomeSource(next === incomeSource ? null : next)} />
            </Dimension>
            <Dimension label="Frecuencia">
              <ChipGroup label="Frecuencia" options={toOptions(INCOME_FREQUENCY_LABEL)} value={incomeFrequency} onChange={(next) => setIncomeFrequency(next === incomeFrequency ? null : next)} />
            </Dimension>
          </div>
        )}
      </Card>
      <CategoryPickerModal
        isOpen={pickerTarget !== null}
        nature={nature}
        categories={categories}
        value={typeof pickerTarget === 'number' ? rows?.[pickerTarget]?.categoryId ?? '' : categoryId}
        onSelect={pickCategory}
        onManage={onManageCategories}
        onClose={() => setPickerTarget(null)}
      />
    </form>
  );
}

function Dimension({ label, children, informationTopic }: { label: string; children: ReactNode; informationTopic?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between"><span className="text-label text-content-secondary">{label}</span>{informationTopic && <InformationButton topic={informationTopic} />}</div>
      {children}
    </div>
  );
}
