import { AlertCircle, ArrowDownLeft, ArrowUpRight, Check, Info, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CATEGORIES,
  type Category,
  type SavingsGoal,
  type Transaction,
  type TransactionType,
} from '../types/finance';
import { formatDisplayDate, getTodayLocalDateString } from '../utils/dates';
import { calculateGoalImpactPreview } from '../utils/phase2Calculations';
import {
  validateTransactionInput,
  type TransactionFormErrors,
} from '../utils/validation';

export interface EntryPayload {
  date: string;
  type: TransactionType;
  category: Category;
  amount: number;
  note?: string;
}

interface EntryFormProps {
  editingTransaction: Transaction | null;
  currentBalance: number;
  goal: SavingsGoal | null;
  onSaveNew: (entry: EntryPayload) => void;
  onSaveEdit: (id: string, entry: EntryPayload) => void;
  onCancelEdit: () => void;
  amountInputRef?: React.RefObject<HTMLInputElement | null>;
}

export function EntryForm({
  editingTransaction,
  currentBalance,
  goal,
  onSaveNew,
  onSaveEdit,
  onCancelEdit,
  amountInputRef,
}: EntryFormProps) {
  const [type, setType] = useState<TransactionType>('out');
  const [date, setDate] = useState<string>(() => getTodayLocalDateString());
  const [dateBadInput, setDateBadInput] = useState(false);
  const [category, setCategory] = useState<Category>('Food & Snacks');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<TransactionFormErrors>({});

  const dateRef = useRef<HTMLInputElement>(null);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setDate(editingTransaction.date);
      setDateBadInput(false);
      setCategory(editingTransaction.category);
      setAmount(String(editingTransaction.amount));
      setNote(editingTransaction.note ?? '');
      setErrors({});
    } else {
      setType('out');
      setDate(getTodayLocalDateString());
      setDateBadInput(false);
      setCategory('Food & Snacks');
      setAmount('');
      setNote('');
      setErrors({});
    }
  }, [editingTransaction]);

  const handleTypeSelect = (nextType: TransactionType) => {
    setType(nextType);
    if (!editingTransaction) {
      if (nextType === 'in' && category === 'Food & Snacks') {
        setCategory('Pocket Money');
      } else if (nextType === 'out' && category === 'Pocket Money') {
        setCategory('Food & Snacks');
      }
    }
    setErrors((prev) => ({ ...prev, type: undefined }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;

    const domDate = dateRef.current ? dateRef.current.value : date;
    const currentBadDate = dateBadInput || Boolean(dateRef.current?.validity?.badInput);
    const result = validateTransactionInput({
      date: currentBadDate ? '' : domDate,
      dateBadInput: currentBadDate,
      type,
      category,
      amount,
      note,
    });

    if (!result.validData) {
      setErrors(result.errors);
      return;
    }

    submitLockRef.current = true;
    try {
      if (editingTransaction) {
        onSaveEdit(editingTransaction.id, result.validData);
      } else {
        onSaveNew(result.validData);
        setDate(getTodayLocalDateString());
        setDateBadInput(false);
        setAmount('');
        setNote('');
      }
      setErrors({});
    } finally {
      window.setTimeout(() => {
        submitLockRef.current = false;
      }, 150);
    }
  };

  const isEditing = editingTransaction !== null;

  const goalImpact = calculateGoalImpactPreview({
    currentBalance,
    goal,
    draftType: type,
    draftAmountRaw: amount,
    isEditing,
    todayDateStr: getTodayLocalDateString(),
  });

  return (
    <section
      id="entry-form"
      aria-labelledby="entry-form-heading"
      className="mw-card-lift rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 transition-colors duration-200"
    >
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h2
            id="entry-form-heading"
            className="text-base sm:text-lg font-semibold text-slate-950 dark:text-slate-50"
          >
            {isEditing ? 'Edit Transaction' : 'Add Transaction'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {isEditing
              ? `Updating entry from ${formatDisplayDate(editingTransaction.date)}`
              : 'Record pocket money received or an everyday expense.'}
          </p>
        </div>

        {isEditing && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-[44px] sm:min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-stone-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/45 dark:hover:bg-slate-800 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Type Segmented Toggle */}
        <fieldset className="space-y-1.5">
          <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Transaction Type
          </legend>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-stone-100 dark:bg-slate-800/90 p-1 transition-colors duration-200">
            <button
              type="button"
              onClick={() => handleTypeSelect('in')}
              aria-pressed={type === 'in'}
              className={`min-h-[44px] inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                type === 'in'
                  ? 'bg-emerald-50/85 dark:bg-emerald-950/55 text-emerald-900 dark:text-emerald-200 shadow-xs border border-emerald-400/70 dark:border-emerald-700/80 hover:border-emerald-500/80'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/75 dark:hover:bg-slate-900/60 hover:text-emerald-800 dark:hover:text-emerald-300 border border-transparent hover:border-emerald-300/60 dark:hover:border-emerald-700/60'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Money In</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeSelect('out')}
              aria-pressed={type === 'out'}
              className={`min-h-[44px] inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                type === 'out'
                  ? 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 shadow-xs border border-stone-200/80 dark:border-slate-700 hover:border-stone-300 dark:hover:border-slate-600'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/75 dark:hover:bg-slate-900/60 hover:text-rose-700 dark:hover:text-rose-300 border border-transparent hover:border-stone-300/70 dark:hover:border-slate-700'
              }`}
            >
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Money Out</span>
            </button>
          </div>
          {errors.type && (
            <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
              {errors.type}
            </p>
          )}
        </fieldset>

        {/* Amount */}
        <div className="space-y-1.5">
          <label
            htmlFor="entry-amount"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Amount (₹) <span className="text-rose-700 dark:text-rose-400">*</span>
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500 dark:text-slate-400"
            >
              ₹
            </span>
            <input
              ref={amountInputRef}
              id="entry-amount"
              name="amount"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 250"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'entry-amount-error' : undefined}
              className={`min-h-[44px] w-full rounded-xl border bg-white dark:bg-slate-950 pl-8 pr-3.5 py-2.5 text-sm font-medium text-slate-950 dark:text-slate-50 tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                errors.amount
                  ? 'border-rose-500 dark:border-rose-500 hover:border-rose-600'
                  : 'border-stone-300 dark:border-slate-700 hover:border-emerald-500/70 dark:hover:border-emerald-500/70 hover:bg-stone-50/40 dark:hover:bg-slate-900/70'
              }`}
            />
          </div>
          {errors.amount && (
            <p
              id="entry-amount-error"
              role="alert"
              className="text-xs font-medium text-rose-700 dark:text-rose-400"
            >
              {errors.amount}
            </p>
          )}

          {goalImpact.kind === 'no-goal' && (
            <p
              data-testid="goal-impact-preview"
              className="flex items-start gap-2 rounded-xl border border-stone-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950/70 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed transition-colors duration-200"
            >
              <Info
                className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>Set a savings goal to preview its impact.</span>
            </p>
          )}

          {goalImpact.kind === 'message' && (
            <p
              data-testid="goal-impact-preview"
              aria-live="polite"
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium leading-relaxed tabular-nums transition-colors duration-200 ${
                goalImpact.tone === 'danger'
                  ? 'border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/45 text-rose-800 dark:text-rose-200'
                  : goalImpact.tone === 'warning'
                    ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                    : 'border-stone-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950/70 text-slate-700 dark:text-slate-200'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{goalImpact.text}</span>
            </p>
          )}
        </div>

        {/* Date & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 min-w-0">
            <label
              htmlFor="entry-date"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Date <span className="text-rose-700 dark:text-rose-400">*</span>
            </label>
            <input
              ref={dateRef}
              id="entry-date"
              name="date"
              type="date"
              value={date}
              onInput={(e) => {
                const bad = Boolean(e.currentTarget.validity?.badInput);
                setDateBadInput(bad);
                setDate(e.currentTarget.value);
                if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              onChange={(e) => {
                const bad = Boolean(e.currentTarget.validity?.badInput);
                setDateBadInput(bad);
                setDate(e.target.value);
                if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'entry-date-error' : undefined}
              className={`min-h-[44px] w-full max-w-full cursor-pointer rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-slate-950 dark:text-slate-50 tabular-nums transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                errors.date
                  ? 'border-rose-500 dark:border-rose-500 hover:border-rose-600'
                  : 'border-stone-300 dark:border-slate-700 hover:border-emerald-500/70 dark:hover:border-emerald-500/70 hover:bg-stone-50/40 dark:hover:bg-slate-900/70'
              }`}
            />
            {errors.date && (
              <p
                id="entry-date-error"
                role="alert"
                className="text-xs font-medium text-rose-700 dark:text-rose-400"
              >
                {errors.date}
              </p>
            )}
          </div>

          <div className="space-y-1.5 min-w-0">
            <label
              htmlFor="entry-category"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Category <span className="text-rose-700 dark:text-rose-400">*</span>
            </label>
            <select
              id="entry-category"
              name="category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as Category);
                if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }));
              }}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'entry-category-error' : undefined}
              className={`min-h-[44px] w-full cursor-pointer rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-slate-950 dark:text-slate-50 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                errors.category
                  ? 'border-rose-500 dark:border-rose-500 hover:border-rose-600'
                  : 'border-stone-300 dark:border-slate-700 hover:border-emerald-500/70 dark:hover:border-emerald-500/70 hover:bg-stone-50/40 dark:hover:bg-slate-900/70'
              }`}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p
                id="entry-category-error"
                role="alert"
                className="text-xs font-medium text-rose-700 dark:text-rose-400"
              >
                {errors.category}
              </p>
            )}
          </div>
        </div>

        {/* Optional Note */}
        <div className="space-y-1.5">
          <label
            htmlFor="entry-note"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Note <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
          </label>
          <input
            id="entry-note"
            name="note"
            type="text"
            maxLength={140}
            placeholder="e.g. Canteen lunch, metro card, monthly allowance"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              if (errors.note) setErrors((prev) => ({ ...prev, note: undefined }));
            }}
            aria-invalid={Boolean(errors.note)}
            aria-describedby={errors.note ? 'entry-note-error' : undefined}
            className={`min-h-[44px] w-full rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-950 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
              errors.note
                ? 'border-rose-500 dark:border-rose-500 hover:border-rose-600'
                : 'border-stone-300 dark:border-slate-700 hover:border-emerald-500/70 dark:hover:border-emerald-500/70 hover:bg-stone-50/40 dark:hover:bg-slate-900/70'
            }`}
          />
          {errors.note && (
            <p
              id="entry-note-error"
              role="alert"
              className="text-xs font-medium text-rose-700 dark:text-rose-400"
            >
              {errors.note}
            </p>
          )}
        </div>

        {/* Submit & Cancel */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            className="min-h-[46px] flex-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-700 dark:bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 md:hover:-translate-y-px md:hover:shadow-xs active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          >
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isEditing ? 'Save Changes' : 'Save Entry'}</span>
          </button>

          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="min-h-[46px] inline-flex cursor-pointer items-center justify-center rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/45 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
