import { Sparkles } from 'lucide-react';
import type { CoachInsight } from '../utils/phase2Calculations';

interface CoachCardProps {
  insights: CoachInsight[];
}

export function CoachCard({ insights }: CoachCardProps) {
  return (
    <section
      id="coach"
      aria-labelledby="coach-heading"
      className="mw-card-lift h-full rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col gap-4 transition-colors duration-200"
    >
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <Sparkles
            className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>Rule-Based Guidance</span>
        </div>
        <h2
          id="coach-heading"
          className="text-base sm:text-lg font-semibold text-slate-950 dark:text-slate-50 mt-0.5"
        >
          MoneyWise Coach
        </h2>
      </div>

      {insights.length === 0 ? (
        <div data-testid="coach-empty" className="py-2 space-y-1.5">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Waiting for enough activity
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Log a few Money In or Money Out entries (and optionally set a savings goal) to unlock tailored spending and pacing notes computed directly from your history.
          </p>
        </div>
      ) : (
        <ul
          className="divide-y divide-stone-200 dark:divide-slate-800"
          aria-label="MoneyWise Coach insights"
        >
          {insights.map((insight) => (
            <li
              key={insight.id}
              data-testid={`coach-insight-${insight.id}`}
              className="py-3 first:pt-0 last:pb-0 space-y-1"
            >
              <p
                className={`text-xs font-semibold ${
                  insight.tone === 'positive'
                    ? 'text-emerald-800 dark:text-emerald-400'
                    : insight.tone === 'attention'
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {insight.title}
              </p>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed tabular-nums">
                {insight.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
