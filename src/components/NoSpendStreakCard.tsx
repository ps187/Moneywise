import { Flame } from 'lucide-react';
import { formatDisplayDate } from '../utils/dates';
import type { NoSpendStreakResult } from '../utils/phase2Calculations';

interface NoSpendStreakCardProps {
  streak: NoSpendStreakResult;
}

export function NoSpendStreakCard({ streak }: NoSpendStreakCardProps) {
  const dayUnit = streak.streakDays === 1 ? 'day' : 'days';

  return (
    <section
      aria-labelledby="streak-heading"
      className="mw-card-lift h-full rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-colors duration-200"
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/50">
              <Flame
                className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0"
                aria-hidden="true"
              />
            </span>
            <h2 id="streak-heading" className="font-semibold text-slate-900 dark:text-slate-100">
              No-Spend Streak
            </h2>
          </div>
          {streak.status === 'active' && (
            <span
              className={`text-xs font-medium ${
                streak.streakDays > 0
                  ? 'text-emerald-800 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {streak.spentToday ? 'Counted from yesterday' : 'Includes today'}
            </span>
          )}
        </div>

        <p
          data-testid="no-spend-streak-count"
          className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-slate-50 tabular-nums"
        >
          {streak.streakDays} {dayUnit}
        </p>
      </div>

      <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        {streak.status === 'no-history' ? (
          <p>
            Log your transactions to track consecutive calendar days without a Money Out entry.
          </p>
        ) : streak.spentToday ? (
          streak.streakDays === 0 ? (
            <p>
              You recorded a Money Out entry today, with no consecutive spend-free days recorded ending yesterday. Money In entries do not break the streak.
            </p>
          ) : (
            <p>
              You recorded a Money Out entry today, so your streak counts consecutive spend-free days ending yesterday. Money In entries do not break the streak.
            </p>
          )
        ) : streak.lastSpendDate ? (
          <p>
            Spend-free since your last Money Out entry on {formatDisplayDate(streak.lastSpendDate)}. Money In entries do not break your streak.
          </p>
        ) : (
          <p>
            No Money Out entries recorded yet since you started tracking. Money In entries do not break your streak.
          </p>
        )}
      </div>
    </section>
  );
}
