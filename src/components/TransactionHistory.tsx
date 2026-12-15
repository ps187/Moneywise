import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, type Category, type FilterState, type Transaction } from '../types/finance';
import { formatDisplayDate } from '../utils/dates';
import { formatSignedINR } from '../utils/format';
import { validateFilterDateRange } from '../utils/validation';

interface TransactionHistoryProps {
  allTransactionsCount: number;
  filteredTransactions: Transaction[];
  filters: FilterState;
  editingId: string | null;
  onFiltersChange: (next: FilterState) => void;
  onClearFilters: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onRequestDelete: (tx: Transaction) => void;
  onLoadDemoClick: () => void;
}

export function TransactionHistory({
  allTransactionsCount,
  filteredTransactions,
  filters,
  editingId,
  onFiltersChange,
  onClearFilters,
  onEditTransaction,
  onRequestDelete,
  onLoadDemoClick,
}: TransactionHistoryProps) {
  const [startBadInput, setStartBadInput] = useState(false);
  const [endBadInput, setEndBadInput] = useState(false);

  const dateRangeError = validateFilterDateRange(
    filters.startDate,
    filters.endDate,
    startBadInput,
    endBadInput,
  );

  const hasActiveFilters =
    filters.category !== 'All' ||
    filters.startDate !== '' ||
    filters.endDate !== '' ||
    filters.query.trim() !== '' ||
    startBadInput ||
    endBadInput;

  const handleClear = () => {
    setStartBadInput(false);
    setEndBadInput(false);
    onClearFilters();
  };

  return (
    <section
      id="history"
      aria-labelledby="history-heading"
      className="mw-card-lift rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5 transition-colors duration-200"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="history-heading"
            className="text-base sm:text-lg font-semibold text-slate-950 dark:text-slate-50"
          >
            Transaction History
          </h2>
          <p
            data-testid="history-count"
            className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 tabular-nums mt-0.5"
          >
            {dateRangeError
              ? 'Fix the date filter to view matching entries.'
              : allTransactionsCount === 0
                ? '0 entries'
                : hasActiveFilters
                  ? `Showing ${filteredTransactions.length} of ${allTransactionsCount} entries`
                  : `${allTransactionsCount} ${allTransactionsCount === 1 ? 'entry' : 'entries'} · Newest first`}
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-[44px] sm:min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/45 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear filters</span>
          </button>
        )}
      </div>

      {/* Filter & Search Controls */}
      <div className="space-y-3 border-b border-stone-200 dark:border-slate-800 pb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Live Search */}
          <div className="space-y-1">
            <label
              htmlFor="filter-search"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Search notes or category
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <input
                id="filter-search"
                type="search"
                placeholder="Search e.g. coffee, metro, books..."
                value={filters.query}
                onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm text-slate-950 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 hover:border-emerald-500/70 dark:hover:border-emerald-500/70 hover:bg-stone-50/40 dark:hover:bg-slate-900/70 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="space-y-1">
            <label
              htmlFor="filter-category"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) =>
                onFiltersChange({ ...filters, category: e.target.value as 'All' | Category })
              }
              className="min-h-[44px] w-full cursor-pointer rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-medium text-slate-950 dark:text-slate-50 hover:border-emerald-500/70 dark:hover:border-emerald-500/70 hover:bg-stone-50/40 dark:hover:bg-slate-900/70 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1 min-w-0">
            <label
              htmlFor="filter-start-date"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              From date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => {
                setStartBadInput(Boolean(e.currentTarget.validity?.badInput));
                onFiltersChange({ ...filters, startDate: e.target.value });
              }}
              aria-invalid={Boolean(dateRangeError)}
              className={`min-h-[44px] w-full max-w-full cursor-pointer rounded-xl border bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-950 dark:text-slate-50 tabular-nums transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                dateRangeError
                  ? 'border-rose-500 dark:border-rose-500 hover:border-rose-600'
                  : 'border-stone-300 dark:border-slate-700 hover:border-emerald-500/70 dark:hover:border-emerald-500/70 hover:bg-stone-50/40 dark:hover:bg-slate-900/70'
              }`}
            />
          </div>

          <div className="space-y-1 min-w-0">
            <label
              htmlFor="filter-end-date"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              To date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => {
                setEndBadInput(Boolean(e.currentTarget.validity?.badInput));
                onFiltersChange({ ...filters, endDate: e.target.value });
              }}
              aria-invalid={Boolean(dateRangeError)}
              className={`min-h-[44px] w-full max-w-full cursor-pointer rounded-xl border bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-950 dark:text-slate-50 tabular-nums transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                dateRangeError
                  ? 'border-rose-500 dark:border-rose-500 hover:border-rose-600'
                  : 'border-stone-300 dark:border-slate-700 hover:border-emerald-500/70 dark:hover:border-emerald-500/70 hover:bg-stone-50/40 dark:hover:bg-slate-900/70'
              }`}
            />
          </div>
        </div>

        {dateRangeError && (
          <div
            role="alert"
            data-testid="filter-date-error"
            className="flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/45 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{dateRangeError}</span>
          </div>
        )}
      </div>

      {/* Results Area */}
      {dateRangeError ? (
        <div className="py-8 text-center text-sm text-slate-600 dark:text-slate-400">
          Adjust the date range above or clear filters to display transactions.
        </div>
      ) : allTransactionsCount === 0 ? (
        <div data-testid="empty-history" className="py-10 px-4 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Your pocket money ledger is empty
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Add your first Money In or Money Out entry using the form, or load a sample student profile to explore how MoneyWise works.
          </p>
          <div>
            <button
              type="button"
              onClick={onLoadDemoClick}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              Load Demo Data
            </button>
          </div>
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div data-testid="empty-filtered-history" className="py-10 px-4 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No matching transactions
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
            Try loosening your search keyword, category, or date range.
          </p>
          <div>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              Clear all filters
            </button>
          </div>
        </div>
      ) : (
        <ul
          className="divide-y divide-stone-200/80 dark:divide-slate-800"
          aria-label="Saved transactions"
        >
          {filteredTransactions.map((tx) => {
            const isIn = tx.type === 'in';
            const isBeingEdited = editingId === tx.id;
            const txLabel = `${tx.category} (${formatSignedINR(tx.amount, tx.type)}) on ${formatDisplayDate(tx.date)}`;

            return (
              <li
                key={tx.id}
                data-testid="transaction-row"
                className={`py-3.5 first:pt-1 last:pb-1 transition-colors duration-200 rounded-xl -mx-2 px-2 ${
                  isBeingEdited
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/35'
                    : 'hover:bg-stone-50/80 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors duration-200 ${
                        isIn
                          ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                          : 'border-rose-200 dark:border-rose-800/80 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400'
                      }`}
                      aria-hidden="true"
                    >
                      {isIn ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-slate-950 dark:text-slate-50">
                          {tx.category}
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-stone-400 dark:text-slate-600 text-xs"
                        >
                          ·
                        </span>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {isIn ? 'Money In' : 'Money Out'}
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-stone-400 dark:text-slate-600 text-xs"
                        >
                          ·
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatDisplayDate(tx.date)}
                        </span>
                      </div>

                      {tx.note && (
                        <p className="text-sm text-slate-600 dark:text-slate-400 break-words leading-snug">
                          {tx.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span
                      className={`text-sm sm:text-base font-bold tabular-nums ${
                        isIn
                          ? 'text-emerald-800 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {formatSignedINR(tx.amount, tx.type)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        aria-label={`Edit ${txLabel}`}
                        className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-transparent px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-emerald-200 dark:hover:border-emerald-800/70 hover:bg-emerald-50/75 dark:hover:bg-emerald-950/45 hover:text-emerald-800 dark:hover:text-emerald-300 active:scale-[0.97] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(tx)}
                        aria-label={`Delete ${txLabel}`}
                        className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-transparent px-2 py-1 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800/70 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-800 dark:hover:text-rose-300 active:scale-[0.97] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
