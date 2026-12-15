import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { MonthlyBudget } from '../types/finance';
import { validateMonthlyBudgetInput, type BudgetFormErrors } from '../utils/validation';

interface BudgetModalProps {
  isOpen: boolean;
  currentBudget: MonthlyBudget | null;
  onClose: () => void;
  onSaveBudget: (budget: MonthlyBudget) => void;
  onRemoveBudget: () => void;
}

export function BudgetModal({
  isOpen,
  currentBudget,
  onClose,
  onSaveBudget,
  onRemoveBudget,
}: BudgetModalProps) {
  const [limitAmount, setLimitAmount] = useState('');
  const [errors, setErrors] = useState<BudgetFormErrors>({});
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLimitAmount(currentBudget ? String(currentBudget.limitAmount) : '');
    setErrors({});
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [isOpen, currentBudget]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateMonthlyBudgetInput(limitAmount);
    if (!result.validData) {
      setErrors(result.errors);
      return;
    }
    onSaveBudget(result.validData);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 dark:bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4 transition-colors duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="budget-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-5 transition-colors duration-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="budget-modal-title"
              className="text-lg font-bold text-slate-950 dark:text-slate-50"
            >
              {currentBudget ? 'Edit Monthly Budget' : 'Set Monthly Budget'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Cap your total Money Out spending for each calendar month.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close monthly budget dialog"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white active:scale-95 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="budget-limit"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Monthly limit (₹) <span className="text-rose-700 dark:text-rose-400">*</span>
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500 dark:text-slate-400"
              >
                ₹
              </span>
              <input
                ref={inputRef}
                id="budget-limit"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 1500"
                value={limitAmount}
                onChange={(e) => {
                  setLimitAmount(e.target.value);
                  if (errors.limitAmount) setErrors({});
                }}
                aria-invalid={Boolean(errors.limitAmount)}
                aria-describedby={errors.limitAmount ? 'budget-limit-error' : undefined}
                className={`min-h-[44px] w-full rounded-xl border bg-white dark:bg-slate-950 pl-8 pr-3.5 py-2.5 text-sm font-medium text-slate-950 dark:text-slate-50 tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                  errors.limitAmount
                    ? 'border-rose-500 dark:border-rose-500 hover:border-rose-600'
                    : 'border-stone-300 dark:border-slate-700 hover:border-emerald-500/70 dark:hover:border-emerald-500/70 hover:bg-stone-50/40 dark:hover:bg-slate-900/70'
                }`}
              />
            </div>
            {errors.limitAmount && (
              <p
                id="budget-limit-error"
                role="alert"
                className="text-xs font-medium text-rose-700 dark:text-rose-400"
              >
                {errors.limitAmount}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {currentBudget ? (
              <button
                type="button"
                onClick={() => {
                  onRemoveBudget();
                  onClose();
                }}
                className="min-h-[44px] cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/45 active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
              >
                Remove Budget
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] cursor-pointer rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/45 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] cursor-pointer rounded-xl bg-emerald-700 dark:bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 md:hover:-translate-y-px md:hover:shadow-xs active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                Save Budget
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
