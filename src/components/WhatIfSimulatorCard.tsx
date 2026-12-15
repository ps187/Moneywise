import { SlidersHorizontal } from 'lucide-react';
import { formatINR } from '../utils/format';
import type { WhatIfSimulation } from '../utils/phase2Calculations';

interface WhatIfSimulatorCardProps {
  reductionPercent: number;
  onReductionChange: (pct: number) => void;
  simulation: WhatIfSimulation;
}

export function WhatIfSimulatorCard({
  reductionPercent,
  onReductionChange,
  simulation,
}: WhatIfSimulatorCardProps) {
  return (
    <section
      aria-labelledby="simulator-heading"
      className="mw-card-lift h-full rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-colors duration-200"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <SlidersHorizontal
            className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>What-If Savings Simulator</span>
        </div>

        <h2
          id="simulator-heading"
          className="text-base sm:text-lg font-semibold text-slate-950 dark:text-slate-50"
        >
          {simulation.hasRecentExpenses && simulation.topCategory
            ? `What if I cut ${simulation.topCategory} by ${simulation.reductionPercent}%?`
            : 'What if I cut my top expense?'}
        </h2>
      </div>

      {!simulation.hasExpenses ? (
        <div data-testid="simulator-empty" className="py-2 space-y-1.5">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No expenses recorded yet
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Log Money Out entries to discover your top spending category and simulate how much you could save each month.
          </p>
        </div>
      ) : !simulation.hasRecentExpenses ? (
        <div data-testid="simulator-no-recent" className="py-2 space-y-1.5">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No expenses in the last 30 days
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Add a recent Money Out entry within the last 30 days to simulate monthly savings.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Slider Control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
              <label
                htmlFor="what-if-slider"
                className="font-semibold text-slate-700 dark:text-slate-200"
              >
                Spending reduction
              </label>
              <span
                data-testid="what-if-percent"
                className="text-sm font-bold text-emerald-800 dark:text-emerald-400 tabular-nums"
              >
                {simulation.reductionPercent}%
              </span>
            </div>

            <div className="flex min-h-[44px] items-center">
              <input
                id="what-if-slider"
                type="range"
                min={10}
                max={50}
                step={5}
                value={reductionPercent}
                onChange={(e) => onReductionChange(Number(e.target.value))}
                aria-valuemin={10}
                aria-valuemax={50}
                aria-valuenow={reductionPercent}
                aria-valuetext={`${reductionPercent}% reduction`}
                className="h-2.5 w-full cursor-pointer accent-emerald-700 dark:accent-emerald-500 hover:accent-emerald-600 dark:hover:accent-emerald-400 rounded-lg bg-stone-200 dark:bg-slate-700 hover:bg-emerald-200/80 dark:hover:bg-emerald-900/60 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-4 dark:focus-visible:ring-offset-slate-900"
              />
            </div>

            <div className="flex justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              <span>10%</span>
              <span>30%</span>
              <span>50%</span>
            </div>
          </div>

          {/* Results Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-stone-200 dark:border-slate-800 pt-4">
            <div className="space-y-0.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Estimated Monthly Savings
              </span>
              <p
                data-testid="what-if-monthly-savings"
                className="text-xl font-bold text-emerald-800 dark:text-emerald-400 tabular-nums"
              >
                {formatINR(simulation.estimatedMonthlySavings)}
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {' '}
                  / month
                </span>
              </p>
            </div>

            <div className="space-y-0.5 sm:border-l sm:border-stone-200 dark:sm:border-slate-800 sm:pl-4">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Goal Timeline Impact
              </span>
              <p
                data-testid="what-if-days-earlier"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug"
              >
                {simulation.timelineStatus === 'estimated' && simulation.daysEarlier > 0 && (
                  <>
                    About {simulation.daysEarlier}{' '}
                    {simulation.daysEarlier === 1 ? 'day' : 'days'} earlier{' '}
                    <span className="font-normal text-slate-600 dark:text-slate-400 tabular-nums">
                      (~{simulation.projectedDaysNeeded}d vs {simulation.currentDaysRemaining}d)
                    </span>
                  </>
                )}
                {simulation.timelineStatus === 'estimated' && simulation.daysEarlier === 0 && (
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Less than 1 full day earlier at this pace
                  </span>
                )}
                {simulation.timelineStatus === 'no-goal' && (
                  <span className="font-normal text-slate-600 dark:text-slate-400">
                    Set a savings goal to estimate days saved.
                  </span>
                )}
                {simulation.timelineStatus === 'goal-reached' && (
                  <span className="font-medium text-emerald-800 dark:text-emerald-400">
                    Goal already reached—extra buffer saved.
                  </span>
                )}
                {simulation.timelineStatus === 'overdue-goal' && (
                  <span className="font-normal text-slate-600 dark:text-slate-400">
                    Target date passed—update goal date to estimate timeline impact.
                  </span>
                )}
                {simulation.timelineStatus === 'today-target' && (
                  <span className="font-normal text-slate-600 dark:text-slate-400">
                    Target date is today—future cuts won&apos;t move today&apos;s deadline.
                  </span>
                )}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed tabular-nums">
            Based on {formatINR(simulation.recentWindowSpend)} spent on {simulation.topCategory} over the last 30 days ({formatINR(simulation.dailyAverageSpend)}/day avg). Simulation only—your balance and entries stay unchanged.
          </p>
        </div>
      )}
    </section>
  );
}
