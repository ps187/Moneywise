import { AlertTriangle, CalendarRange, CheckCircle2, Pencil } from 'lucide-react';
import { formatINR, formatPercentage } from '../utils/format';
import type { MonthlyBudgetStatus } from '../utils/phase2Calculations';

interface MonthlyBudgetCardProps {
  budgetStatus: MonthlyBudgetStatus;
  onOpenBudgetModal: () => void;
}

export function MonthlyBudgetCard({ budgetStatus, onOpenBudgetModal }: MonthlyBudgetCardProps) {
  const {
    hasBudget,
    monthLabel,
    limitAmount,
    spentThisMonth,
    remainingAmount,
    overAmount,
    usagePercent,
    progressWidthPercent,
    status,
  } = budgetStatus;

  const barColor =
    status === 'over'
      ? 'bg-rose-600 dark:bg-rose-500'
      : status === 'warning'
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-gradient-to-r from-emerald-700 to-emerald-500 dark:from-emerald-500 dark:to-emerald-400';

  return (
    <section
      id="budget"
      aria-labelledby="monthly-budget-heading"
      className="mw-card-lift h-full rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-colors duration-200"
    >
      {hasBudget ? (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                  <CalendarRange
                    className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span id="monthly-budget-heading">Monthly Spending Budget</span>
                </span>
                <span aria-hidden="true" className="text-stone-400 dark:text-slate-600">
                  ·
                </span>
                <span className="whitespace-nowrap">{monthLabel}</span>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p
                  data-testid="budget-limit-display"
                  className="text-2xl font-bold text-slate-950 dark:text-slate-50 tabular-nums"
                >
                  {formatINR(limitAmount)}
                </p>
                <span
                  data-testid="budget-remaining-display"
                  className={`text-sm font-medium tabular-nums ${
                    status === 'over'
                      ? 'text-rose-700 dark:text-rose-400 font-semibold'
                      : status === 'warning'
                        ? 'text-amber-800 dark:text-amber-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {overAmount > 0
                    ? `${formatINR(overAmount)} over budget`
                    : `${formatINR(remainingAmount)} left this month`}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenBudgetModal}
              className="inline-flex min-h-[44px] sm:min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <Pencil className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span>Edit Budget</span>
            </button>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <span className="font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                {formatPercentage(usagePercent)} of monthly limit used
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                {formatINR(spentThisMonth)} / {formatINR(limitAmount)}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Monthly spending budget usage"
              aria-valuenow={Math.round(usagePercent)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-3 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-slate-800 border border-stone-200/80 dark:border-slate-700/80 transition-colors duration-200"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ease-out ${barColor}`}
                style={{ width: `${progressWidthPercent}%` }}
              />
            </div>

            {status === 'over' && (
              <p
                data-testid="budget-warning-over"
                role="status"
                className="flex items-start gap-2 text-xs font-semibold text-rose-700 dark:text-rose-400 leading-relaxed"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {overAmount > 0
                    ? `Over budget by ${formatINR(overAmount)} for ${monthLabel}. Pause non-essential Money Out entries or adjust your budget.`
                    : `You have reached 100% of your ${formatINR(limitAmount)} budget for ${monthLabel}.`}
                </span>
              </p>
            )}

            {status === 'warning' && (
              <p
                data-testid="budget-warning-80"
                role="status"
                className="flex items-start gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300 leading-relaxed"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Approaching limit: you&apos;ve used {formatPercentage(usagePercent)} of your monthly budget with {formatINR(remainingAmount)} left.
                </span>
              </p>
            )}

            {status === 'ok' && (
              <p className="flex items-center gap-1.5 text-xs text-emerald-800 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {spentThisMonth === 0
                    ? `No Money Out entries recorded yet in ${monthLabel}.`
                    : `On track: ${formatINR(remainingAmount)} remaining in your ${monthLabel} budget.`}
                </span>
              </p>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1">
          <div className="space-y-1.5 max-w-md">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <CalendarRange
                className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <h2 id="monthly-budget-heading">Monthly Spending Budget</h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Set an optional Money Out limit for {monthLabel} (currently {formatINR(spentThisMonth)} spent) to get alerts at 80% and 100%.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBudgetModal}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <span>Set Budget</span>
          </button>
        </div>
      )}
    </section>
  );
}
