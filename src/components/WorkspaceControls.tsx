import { Database, RotateCcw, ShieldCheck } from 'lucide-react';

interface WorkspaceControlsProps {
  hasData: boolean;
  onRequestDemoLoad: () => void;
  onRequestReset: () => void;
}

export function WorkspaceControls({
  hasData,
  onRequestDemoLoad,
  onRequestReset,
}: WorkspaceControlsProps) {
  return (
    <footer className="mw-card-lift rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 transition-colors duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <ShieldCheck
              className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <span>Private &amp; Local-First Storage</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            All pocket money entries, savings goals, budgets, and theme preferences stay in your browser&apos;s{' '}
            <code className="font-mono text-xs bg-stone-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-1.5 py-0.5 rounded">
              localStorage
            </code>
            . Nothing is uploaded or shared over the network.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRequestDemoLoad}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-slate-700/80 md:hover:-translate-y-px active:scale-[0.98] transition-all duration-200 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Database
              className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <span>Load Demo Data</span>
          </button>

          <button
            type="button"
            onClick={onRequestReset}
            disabled={!hasData}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-400 hover:border-rose-300 dark:hover:border-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/45 md:hover:-translate-y-px active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:pointer-events-none transition-all duration-200 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
