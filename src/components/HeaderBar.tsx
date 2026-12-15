import { Moon, Plus, Sun } from 'lucide-react';
import type { ThemeMode } from '../utils/theme';

interface HeaderBarProps {
  theme: ThemeMode;
  onThemeChange: (next: ThemeMode) => void;
  onAddEntryClick: () => void;
}

export function HeaderBar({ theme, onThemeChange, onAddEntryClick }: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 dark:border-slate-800/90 bg-[#F7F6F2]/95 dark:bg-slate-950/95 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 sm:gap-6 px-3 sm:px-6">
        <a
          href="#overview"
          className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 hover:text-emerald-800 dark:hover:text-emerald-300 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 rounded-md transition-colors duration-200"
        >
          <span
            className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>MoneyWise</span>
        </a>

        <nav
          aria-label="Dashboard sections"
          className="hidden md:flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a
            href="#overview"
            className="px-2.5 py-1.5 rounded-lg hover:bg-emerald-50/75 dark:hover:bg-emerald-950/45 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            Overview
          </a>
          <a
            href="#insights"
            className="px-2.5 py-1.5 rounded-lg hover:bg-emerald-50/75 dark:hover:bg-emerald-950/45 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            Insights
          </a>
          <a
            href="#coach"
            className="px-2.5 py-1.5 rounded-lg hover:bg-emerald-50/75 dark:hover:bg-emerald-950/45 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            Coach
          </a>
          <a
            href="#entry-form"
            className="px-2.5 py-1.5 rounded-lg hover:bg-emerald-50/75 dark:hover:bg-emerald-950/45 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            Log Entry
          </a>
          <a
            href="#history"
            className="px-2.5 py-1.5 rounded-lg hover:bg-emerald-50/75 dark:hover:bg-emerald-950/45 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            History
          </a>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Color theme"
            data-testid="theme-toggle"
            className="inline-flex items-center rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-100/90 dark:bg-slate-900 p-0.5 transition-colors duration-200"
          >
            <button
              type="button"
              onClick={() => onThemeChange('light')}
              aria-pressed={theme === 'light'}
              aria-label="Light mode"
              data-testid="theme-light-btn"
              className={`inline-flex min-h-[40px] sm:min-h-[34px] cursor-pointer items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-semibold transition-all duration-200 active:scale-[0.97] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                theme === 'light'
                  ? 'bg-white text-slate-950 shadow-xs border border-emerald-500/45 hover:border-emerald-600/70'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/75 hover:border-emerald-400/50 dark:hover:border-emerald-600/50 hover:text-slate-950 dark:hover:text-white border border-transparent'
              }`}
            >
              <Sun
                className={`h-3.5 w-3.5 shrink-0 ${
                  theme === 'light' ? 'text-emerald-700' : ''
                }`}
                aria-hidden="true"
              />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => onThemeChange('dark')}
              aria-pressed={theme === 'dark'}
              aria-label="Dark mode"
              data-testid="theme-dark-btn"
              className={`inline-flex min-h-[40px] sm:min-h-[34px] cursor-pointer items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-semibold transition-all duration-200 active:scale-[0.97] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                theme === 'dark'
                  ? 'bg-slate-800 text-slate-50 shadow-xs border border-emerald-500/50 hover:border-emerald-400/75'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/75 hover:border-emerald-400/50 dark:hover:border-emerald-600/50 hover:text-slate-950 dark:hover:text-white border border-transparent'
              }`}
            >
              <Moon
                className={`h-3.5 w-3.5 shrink-0 ${
                  theme === 'dark' ? 'text-emerald-400' : ''
                }`}
                aria-hidden="true"
              />
              <span>Dark</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onAddEntryClick}
            className="inline-flex min-h-[44px] sm:min-h-[40px] cursor-pointer items-center gap-1 sm:gap-1.5 rounded-lg bg-emerald-700 dark:bg-emerald-600 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 md:hover:-translate-y-px md:hover:shadow-xs active:scale-[0.98] transition-all duration-200 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>
    </header>
  );
}
