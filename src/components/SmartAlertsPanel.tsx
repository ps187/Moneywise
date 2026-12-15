import { CalendarClock, TrendingUp } from 'lucide-react';
import type { SmartAlerts } from '../utils/calculations';
import { formatDisplayDate } from '../utils/dates';
import { formatINR, formatPercentage } from '../utils/format';

interface SmartAlertsPanelProps {
  alerts: SmartAlerts;
  onOpenGoalModal: () => void;
}

export function SmartAlertsPanel({ alerts, onOpenGoalModal }: SmartAlertsPanelProps) {
  const { dailySavings, topSpending } = alerts;

  return (
    <section
      id="insights"
      aria-labelledby="insights-heading"
      className="mw-card-lift h-full rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col gap-5 transition-colors duration-200"
    >
      <div>
        <h2
          id="insights-heading"
          className="text-base sm:text-lg font-semibold text-slate-950 dark:text-slate-50"
        >
          Smart Insights
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Live pacing and spending highlights calculated from your entries.
        </p>
      </div>

      <div className="divide-y divide-stone-200 dark:divide-slate-800 flex-1 flex flex-col justify-start">
        {/* Insight 1: Daily Savings Needed */}
        <div data-testid="daily-savings-alert" className="pb-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <CalendarClock
              className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <span>Daily Savings Needed</span>
          </div>

          {dailySavings.kind === 'no-goal' && (
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Set a dated goal to calculate your daily savings pace.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Once you pick a target amount and date, MoneyWise will show how much to set aside each day.
              </p>
              <button
                type="button"
                onClick={onOpenGoalModal}
                className="inline-flex min-h-[44px] sm:min-h-[40px] cursor-pointer items-center rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                Set a goal
              </button>
            </div>
          )}

          {dailySavings.kind === 'reached' && (
            <div className="space-y-1">
              <p className="text-base font-bold text-emerald-800 dark:text-emerald-400">
                Goal reached
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed tabular-nums">
                Your current balance meets your target
                {dailySavings.surplus > 0
                  ? ` with ${formatINR(dailySavings.surplus)} to spare.`
                  : '.'}
              </p>
            </div>
          )}

          {dailySavings.kind === 'past-due' && (
            <div className="space-y-1">
              <p className="text-base font-bold text-amber-800 dark:text-amber-300">
                Target date passed ({formatDisplayDate(dailySavings.targetDate)})
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed tabular-nums">
                You still need {formatINR(dailySavings.remainingAmount)} to reach your goal. Update your target date to recalculate a daily pace.
              </p>
            </div>
          )}

          {dailySavings.kind === 'active' && (
            <div className="space-y-1">
              <p className="text-2xl font-bold text-slate-950 dark:text-slate-50 tabular-nums">
                {formatINR(dailySavings.dailyNeeded)}
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400"> / day</span>
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed tabular-nums">
                {dailySavings.isToday
                  ? `Target date is today—save ${formatINR(dailySavings.remainingAmount)} today to reach your goal.`
                  : `Save ${formatINR(dailySavings.dailyNeeded)} per day over the remaining ${dailySavings.daysRemaining} ${
                      dailySavings.daysRemaining === 1 ? 'day' : 'days'
                    } (${formatINR(dailySavings.remainingAmount)} left).`}
              </p>
            </div>
          )}
        </div>

        {/* Insight 2: Largest Spending Category */}
        <div data-testid="top-spending-alert" className="pt-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <TrendingUp
              className="h-4 w-4 text-slate-700 dark:text-slate-300 shrink-0"
              aria-hidden="true"
            />
            <span>Largest Spending Category</span>
          </div>

          {topSpending.kind === 'no-expenses' ? (
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                No expenses recorded yet.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Add a Money Out transaction to spot which category takes the largest share of your spending.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-xl font-bold text-slate-950 dark:text-slate-50">
                {topSpending.category}
                <span className="ml-2 text-sm font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                  ({formatPercentage(topSpending.percentage)})
                </span>
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed tabular-nums">
                Accounts for {formatINR(topSpending.amount)} out of {formatINR(topSpending.totalOut)} in total spending.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
