import { PieChart } from 'lucide-react';
import { useState } from 'react';
import type { Category } from '../types/finance';
import type { CategorySpendItem } from '../utils/calculations';
import { formatINR, formatPercentage } from '../utils/format';

interface SpendingChartProps {
  items: CategorySpendItem[];
  totalSpent: number;
}

const CATEGORY_COLORS: Record<Category, { strokeClass: string; swatchClass: string }> = {
  'Food & Snacks': {
    strokeClass: 'stroke-emerald-700 dark:stroke-emerald-500',
    swatchClass: 'bg-emerald-700 dark:bg-emerald-500',
  },
  Travel: {
    strokeClass: 'stroke-slate-900 dark:stroke-slate-200',
    swatchClass: 'bg-slate-900 dark:bg-slate-200',
  },
  Books: {
    strokeClass: 'stroke-sky-600 dark:stroke-sky-400',
    swatchClass: 'bg-sky-600 dark:bg-sky-400',
  },
  Entertainment: {
    strokeClass: 'stroke-amber-600 dark:stroke-amber-400',
    swatchClass: 'bg-amber-600 dark:bg-amber-400',
  },
  'Pocket Money': {
    strokeClass: 'stroke-indigo-500 dark:stroke-indigo-400',
    swatchClass: 'bg-indigo-500 dark:bg-indigo-400',
  },
  Other: {
    strokeClass: 'stroke-slate-500 dark:stroke-slate-400',
    swatchClass: 'bg-slate-500 dark:bg-slate-400',
  },
};

export function SpendingChart({ items, totalSpent }: SpendingChartProps) {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  const activeItem =
    selectedCategory !== null
      ? items.find((item) => item.category === selectedCategory) ?? null
      : null;

  // Compute SVG donut segments with clean 1px gap
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const segments = items.map((item) => {
    const fraction = totalSpent > 0 ? item.amount / totalSpent : 0;
    const rawLength = fraction * circumference;
    const gap = items.length > 1 ? 3 : 0;
    const length = Math.max(rawLength - gap, 2);
    const offset = cumulativeOffset;
    cumulativeOffset += rawLength;
    return {
      ...item,
      length,
      offset,
      color: CATEGORY_COLORS[item.category],
    };
  });

  const handleToggleCategory = (category: Category) => {
    setSelectedCategory((prev) => (prev === category ? null : category));
  };

  return (
    <section
      aria-labelledby="spending-chart-heading"
      className="mw-card-lift h-full rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col gap-5 transition-colors duration-200"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            id="spending-chart-heading"
            className="text-base sm:text-lg font-semibold text-slate-950 dark:text-slate-50"
          >
            Spending by Category
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {items.length > 0
              ? 'Select any category to inspect its share of total spending.'
              : 'Money Out entries will appear here automatically.'}
          </p>
        </div>

        {activeItem && (
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            className="min-h-[36px] cursor-pointer rounded-lg border border-transparent px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-400 hover:border-emerald-200 dark:hover:border-emerald-800/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 active:scale-[0.98] transition-all duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            Show all
          </button>
        )}
      </div>

      {items.length === 0 || totalSpent <= 0 ? (
        <div
          data-testid="empty-spending-chart"
          className="flex flex-col sm:flex-row items-center gap-5 py-6 px-2"
        >
          <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
            <svg viewBox="0 0 144 144" className="h-36 w-36" aria-hidden="true">
              <circle
                cx="72"
                cy="72"
                r={radius}
                fill="none"
                className="stroke-stone-200 dark:stroke-slate-700 transition-colors duration-200"
                strokeWidth="16"
                strokeDasharray="6 6"
              />
            </svg>
            <PieChart
              className="absolute h-6 w-6 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
          </div>
          <div className="text-center sm:text-left space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              No expenses recorded yet
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs">
              Log a Money Out entry—like snacks, metro travel, or books—to see where your pocket money goes.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-6">
          {/* Interactive Donut */}
          <div className="sm:col-span-5 flex flex-col items-center justify-center">
            <div className="relative h-44 w-44">
              <svg
                viewBox="0 0 144 144"
                className="h-44 w-44 -rotate-90"
                role="img"
                aria-label="Spending distribution donut chart"
              >
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  className="stroke-stone-100 dark:stroke-slate-800 transition-colors duration-200"
                  strokeWidth="18"
                />
                {segments.map((seg) => {
                  const isDimmed = activeItem !== null && activeItem.category !== seg.category;
                  const isFocused = activeItem?.category === seg.category;
                  return (
                    <circle
                      key={seg.category}
                      cx="72"
                      cy="72"
                      r={radius}
                      fill="none"
                      strokeWidth={isFocused ? 21 : 18}
                      strokeDasharray={`${seg.length} ${circumference}`}
                      strokeDashoffset={-seg.offset}
                      strokeLinecap="butt"
                      opacity={isDimmed ? 0.28 : 1}
                      className={`cursor-pointer transition-all duration-200 hover:opacity-100 hover:brightness-110 ${seg.color.strokeClass}`}
                      onClick={() => handleToggleCategory(seg.category)}
                    />
                  );
                })}
              </svg>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[104px]">
                  {activeItem ? activeItem.category : 'Total Spent'}
                </span>
                <span
                  data-testid="chart-center-amount"
                  className="text-base sm:text-lg font-bold text-slate-950 dark:text-slate-50 tabular-nums truncate max-w-[108px]"
                >
                  {formatINR(activeItem ? activeItem.amount : totalSpent)}
                </span>
                <span
                  data-testid="chart-center-subtitle"
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums"
                >
                  {activeItem
                    ? formatPercentage(activeItem.percentage)
                    : `${items.length} ${items.length === 1 ? 'category' : 'categories'}`}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Category List */}
          <div className="sm:col-span-7 space-y-2" role="list" aria-label="Category spending breakdown">
            {segments.map((seg) => {
              const isSelected = activeItem?.category === seg.category;
              return (
                <button
                  key={seg.category}
                  type="button"
                  onClick={() => handleToggleCategory(seg.category)}
                  aria-pressed={isSelected}
                  className={`w-full min-h-[44px] cursor-pointer rounded-xl px-3 py-2 text-left transition-all duration-200 active:scale-[0.99] border focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    isSelected
                      ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/50 shadow-xs'
                      : 'border-transparent hover:border-emerald-300/80 dark:hover:border-emerald-700/70 hover:bg-emerald-50/35 dark:hover:bg-slate-800/80 md:hover:-translate-y-px md:hover:shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100 min-w-0">
                      <span
                        className={`h-2.5 w-2.5 rounded-sm shrink-0 transition-colors duration-200 ${seg.color.swatchClass}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{seg.category}</span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-semibold text-slate-950 dark:text-slate-50">
                        {formatINR(seg.amount)}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 w-11 text-right">
                        {formatPercentage(seg.percentage)}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ease-out ${seg.color.swatchClass}`}
                      style={{ width: `${Math.max(seg.percentage, 2)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
