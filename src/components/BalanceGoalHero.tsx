import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Lock,
  Pencil,
  Target,
  Wallet,
} from 'lucide-react';
import type { FinancialSummary, GoalProgress } from '../utils/calculations';
import { formatDisplayDate } from '../utils/dates';
import { formatINR, formatPercentage } from '../utils/format';
import type { MilestoneBadge } from '../utils/phase2Calculations';
import { CoinStackAccent } from './CoinStackAccent';

interface BalanceGoalHeroProps {
  summary: FinancialSummary;
  goalProgress: GoalProgress;
  milestones: MilestoneBadge[];
  transactionCount: number;
  onOpenGoalModal: () => void;
}

export function BalanceGoalHero({
  summary,
  goalProgress,
  milestones,
  transactionCount,
  onOpenGoalModal,
}: BalanceGoalHeroProps) {
  const balanceNegative = summary.balance < 0;

  return (
    <section id="overview" aria-labelledby="overview-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1
          id="overview-heading"
          className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50"
        >
          Pocket Money &amp; Savings
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 tabular-nums">
          {transactionCount === 0
            ? 'No entries recorded yet'
            : `${transactionCount} ${transactionCount === 1 ? 'entry' : 'entries'} saved locally`}
        </p>
      </div>

      {/* Primary Balance + Savings Goal Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Current Balance Hero */}
        <div className="mw-card-lift lg:col-span-5 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors duration-200">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Current Balance
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  balanceNegative
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-emerald-800 dark:text-emerald-300'
                }`}
              >
                <Wallet
                  className={`h-4 w-4 ${
                    balanceNegative
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                  aria-hidden="true"
                />
                {balanceNegative ? 'Deficit' : 'Available'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <p
                data-testid="current-balance"
                className={`text-3xl sm:text-4xl font-bold tracking-tight tabular-nums ${
                  balanceNegative
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-slate-950 dark:text-slate-50'
                }`}
              >
                {formatINR(summary.balance)}
              </p>
              <CoinStackAccent />
            </div>

            {balanceNegative ? (
              <p className="text-sm text-rose-700 dark:text-rose-400 leading-relaxed">
                Spending exceeds recorded income by {formatINR(Math.abs(summary.balance))}.
              </p>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Net pocket money remaining after all recorded expenses.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-stone-200 dark:border-slate-800 pt-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <ArrowDownLeft
                  className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>Money Received</span>
              </div>
              <p
                data-testid="total-received"
                className="mt-1 text-lg sm:text-xl font-semibold text-emerald-800 dark:text-emerald-400 tabular-nums"
              >
                {formatINR(summary.totalIn)}
              </p>
            </div>

            <div className="border-l border-stone-200 dark:border-slate-800 pl-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-rose-700 dark:text-rose-400"
                  aria-hidden="true"
                />
                <span>Money Spent</span>
              </div>
              <p
                data-testid="total-spent"
                className="mt-1 text-lg sm:text-xl font-semibold text-rose-700 dark:text-rose-400 tabular-nums"
              >
                {formatINR(summary.totalOut)}
              </p>
            </div>
          </div>
        </div>

        {/* Savings Goal Card */}
        <div className="mw-card-lift lg:col-span-7 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors duration-200">
          {goalProgress.hasGoal ? (
            <>
              <div className="flex items-start justify-between gap-3 sm:gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <Target
                        className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="break-words">
                        {goalProgress.label ? `Goal · ${goalProgress.label}` : 'Savings Goal'}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-stone-400 dark:text-slate-600">
                      ·
                    </span>
                    <span className="whitespace-nowrap">
                      By {formatDisplayDate(goalProgress.targetDate)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p
                      data-testid="goal-target"
                      className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-slate-50 tabular-nums"
                    >
                      {formatINR(goalProgress.targetAmount)}
                    </p>
                    {goalProgress.isReached ? (
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Goal reached
                      </span>
                    ) : (
                      <span
                        data-testid="goal-remaining-copy"
                        className="text-sm text-slate-600 dark:text-slate-300 tabular-nums"
                      >
                        {formatINR(goalProgress.remainingAmount)} left to save
                        {goalProgress.isNegativeBalance ? ' (negative balance counts as ₹0 saved)' : ''}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenGoalModal}
                  className="inline-flex min-h-[44px] sm:min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <Pencil className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span>Edit Goal</span>
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {goalProgress.isReached
                      ? 'Target funded from current balance'
                      : goalProgress.isNegativeBalance
                        ? '0% progress — spending exceeds recorded income'
                        : `${formatPercentage(goalProgress.progressPercent)} funded`}
                  </span>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    {formatINR(Math.max(summary.balance, 0))} / {formatINR(goalProgress.targetAmount)}
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label="Savings goal progress"
                  aria-valuenow={Math.round(goalProgress.progressPercent)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-3 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-slate-800 border border-stone-200/80 dark:border-slate-700/80 transition-colors duration-200"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ease-out ${
                      goalProgress.isReached
                        ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 dark:from-emerald-500 dark:to-emerald-400'
                        : 'bg-gradient-to-r from-emerald-700 to-emerald-500 dark:from-emerald-500 dark:to-emerald-400'
                    }`}
                    style={{ width: `${Math.min(Math.max(goalProgress.progressPercent, 0), 100)}%` }}
                  />
                </div>

                {goalProgress.isNegativeBalance && (
                  <p
                    data-testid="negative-goal-explanation"
                    className="text-xs text-rose-700 dark:text-rose-400 leading-relaxed"
                  >
                    Spending exceeds recorded income by {formatINR(Math.abs(summary.balance))}. Negative balances count as ₹0 saved toward your goal, so progress stays at 0% until your balance is positive.
                  </p>
                )}

                {/* Savings Milestone Badges */}
                <div className="border-t border-stone-200 dark:border-slate-800 pt-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Award
                        className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>Savings Milestones</span>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                      {milestones.filter((m) => m.unlocked).length} of {milestones.length} unlocked
                    </span>
                  </div>
                  <ul
                    aria-label="Savings milestone badges"
                    className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                  >
                    {milestones.map((badge) => (
                      <li
                        key={badge.threshold}
                        data-testid={`milestone-${badge.threshold}`}
                        className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors duration-200 ${
                          badge.unlocked
                            ? 'border-emerald-300/80 dark:border-emerald-700/80 bg-emerald-50/75 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200'
                            : 'border-stone-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950/60 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold tabular-nums">{badge.label}</p>
                          <p className="text-[11px] truncate">
                            {badge.unlocked ? 'Unlocked' : 'Locked'}
                          </p>
                        </div>
                        {badge.unlocked ? (
                          <CheckCircle2
                            className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Lock
                            className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col justify-between gap-4 py-1 h-full">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-md">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Target
                      className="h-4 w-4 text-emerald-700 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <span>No savings goal set yet</span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Pick a target amount and deadline—like saving for headphones, books, or a trip—to unlock daily savings guidance and milestone badges.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenGoalModal}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-700 dark:bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 md:hover:-translate-y-px md:hover:shadow-xs active:scale-[0.98] transition-all duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                >
                  <Target className="h-4 w-4" aria-hidden="true" />
                  <span>Set Savings Goal</span>
                </button>
              </div>
              <p className="border-t border-stone-200 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
                Milestone badges at 25%, 50%, 75%, and 100% unlock automatically once you set a savings goal.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
