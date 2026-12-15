import { CheckCircle2, Info, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BalanceGoalHero } from './components/BalanceGoalHero';
import { BudgetModal } from './components/BudgetModal';
import { CoachCard } from './components/CoachCard';
import { ConfirmDialog } from './components/ConfirmDialog';
import { EntryForm, type EntryPayload } from './components/EntryForm';
import { GoalModal } from './components/GoalModal';
import { HeaderBar } from './components/HeaderBar';
import { MonthlyBudgetCard } from './components/MonthlyBudgetCard';
import { MouseEmeraldFollower } from './components/MouseEmeraldFollower';
import { NoSpendStreakCard } from './components/NoSpendStreakCard';
import { SmartAlertsPanel } from './components/SmartAlertsPanel';
import { SpendingChart } from './components/SpendingChart';
import { TransactionHistory } from './components/TransactionHistory';
import { WhatIfSimulatorCard } from './components/WhatIfSimulatorCard';
import { WorkspaceControls } from './components/WorkspaceControls';
import type { FilterState, MonthlyBudget, SavingsGoal, Transaction } from './types/finance';
import {
  calculateAlerts,
  calculateGoalProgress,
  calculateSpendingByCategory,
  calculateSummary,
  filterTransactions,
  sortTransactionsNewestFirst,
} from './utils/calculations';
import { formatDisplayDate, getTodayLocalDateString } from './utils/dates';
import { createDemoDataset } from './utils/demoData';
import { formatSignedINR } from './utils/format';
import {
  calculateCoachInsights,
  calculateMilestoneBadges,
  calculateMonthlyBudgetStatus,
  calculateNoSpendStreak,
  calculateWhatIfSimulation,
} from './utils/phase2Calculations';
import {
  clearAppStorage,
  generateRecordId,
  loadPersistedState,
  saveGoal,
  saveMonthlyBudget,
  saveTransactions,
} from './utils/storage';
import {
  applyThemeToDocument,
  getStoredTheme,
  resolveInitialTheme,
  saveTheme,
  type ThemeMode,
} from './utils/theme';

const INITIAL_FILTERS: FilterState = {
  category: 'All',
  startDate: '',
  endDate: '',
  query: '',
};

type ConfirmAction =
  | { type: 'delete'; transaction: Transaction }
  | { type: 'demo' }
  | { type: 'reset' }
  | null;

interface NoticeBanner {
  tone: 'success' | 'info';
  text: string;
}

export default function App() {
  const [initialLoad] = useState(() => loadPersistedState());
  const [transactions, setTransactions] = useState<Transaction[]>(initialLoad.transactions);
  const [goal, setGoal] = useState<SavingsGoal | null>(initialLoad.goal);
  const [monthlyBudget, setMonthlyBudget] = useState<MonthlyBudget | null>(initialLoad.monthlyBudget);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [whatIfPercent, setWhatIfPercent] = useState<number>(20);
  const [theme, setTheme] = useState<ThemeMode>(() => resolveInitialTheme());
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [notice, setNotice] = useState<NoticeBanner | null>(() =>
    initialLoad.recovered && initialLoad.recoveryMessage
      ? { tone: 'info', text: initialLoad.recoveryMessage }
      : null,
  );

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      if (getStoredTheme() === null) {
        setTheme(event.matches ? 'dark' : 'light');
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const handleThemeChange = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    saveTheme(nextTheme);
  };

  // Skip writing to localStorage on initial mount or immediately after a Reset action.
  const skipPersistTxRef = useRef(true);
  const skipPersistGoalRef = useRef(true);
  const skipPersistBudgetRef = useRef(true);
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (skipPersistTxRef.current) {
      skipPersistTxRef.current = false;
      return;
    }
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    if (skipPersistGoalRef.current) {
      skipPersistGoalRef.current = false;
      return;
    }
    saveGoal(goal);
  }, [goal]);

  useEffect(() => {
    if (skipPersistBudgetRef.current) {
      skipPersistBudgetRef.current = false;
      return;
    }
    saveMonthlyBudget(monthlyBudget);
  }, [monthlyBudget]);

  const todayStr = getTodayLocalDateString();

  const sortedTransactions = useMemo(
    () => sortTransactionsNewestFirst(transactions),
    [transactions],
  );

  const filteredTransactions = useMemo(
    () => filterTransactions(sortedTransactions, filters),
    [sortedTransactions, filters],
  );

  const summary = useMemo(() => calculateSummary(transactions), [transactions]);
  const spendingByCategory = useMemo(
    () => calculateSpendingByCategory(transactions),
    [transactions],
  );
  const goalProgress = useMemo(
    () => calculateGoalProgress(summary.balance, goal),
    [summary.balance, goal],
  );
  const alerts = useMemo(
    () => calculateAlerts(transactions, goal, todayStr),
    [transactions, goal, todayStr],
  );

  const monthlyBudgetStatus = useMemo(
    () => calculateMonthlyBudgetStatus(transactions, monthlyBudget, todayStr),
    [transactions, monthlyBudget, todayStr],
  );
  const noSpendStreak = useMemo(
    () => calculateNoSpendStreak(transactions, todayStr),
    [transactions, todayStr],
  );
  const milestonesResult = useMemo(
    () => calculateMilestoneBadges(summary.balance, goal),
    [summary.balance, goal],
  );
  const whatIfSimulation = useMemo(
    () =>
      calculateWhatIfSimulation({
        transactions,
        goal,
        currentBalance: summary.balance,
        reductionPercent: whatIfPercent,
        todayDateStr: todayStr,
      }),
    [transactions, goal, summary.balance, whatIfPercent, todayStr],
  );
  const coachInsights = useMemo(
    () => calculateCoachInsights({ transactions, goal, todayDateStr: todayStr }),
    [transactions, goal, todayStr],
  );

  const focusEntryForm = () => {
    const el = document.getElementById('entry-form');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      amountInputRef.current?.focus();
    }, 180);
  };

  const handleSaveNewEntry = (payload: EntryPayload) => {
    const newRecord: Transaction = {
      id: generateRecordId(),
      date: payload.date,
      type: payload.type,
      category: payload.category,
      amount: payload.amount,
      note: payload.note,
      createdAt: Date.now(),
    };
    skipPersistTxRef.current = false;
    setTransactions((prev) => [newRecord, ...prev]);
    setNotice({
      tone: 'success',
      text: `Saved ${payload.category} (${formatSignedINR(payload.amount, payload.type)}).`,
    });
  };

  const handleSaveEditEntry = (id: string, payload: EntryPayload) => {
    skipPersistTxRef.current = false;
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === id
          ? {
              ...tx,
              date: payload.date,
              type: payload.type,
              category: payload.category,
              amount: payload.amount,
              note: payload.note,
            }
          : tx,
      ),
    );
    setEditingTransaction(null);
    setNotice({
      tone: 'success',
      text: `Updated ${payload.category} (${formatSignedINR(payload.amount, payload.type)}).`,
    });
  };

  const handleStartEdit = (tx: Transaction) => {
    setEditingTransaction(tx);
    focusEntryForm();
  };

  const handleSaveGoal = (nextGoal: SavingsGoal) => {
    skipPersistGoalRef.current = false;
    setGoal(nextGoal);
    setNotice({
      tone: 'success',
      text: 'Savings goal saved.',
    });
  };

  const handleRemoveGoal = () => {
    skipPersistGoalRef.current = false;
    setGoal(null);
    setNotice({
      tone: 'info',
      text: 'Savings goal removed.',
    });
  };

  const handleSaveBudget = (nextBudget: MonthlyBudget) => {
    skipPersistBudgetRef.current = false;
    setMonthlyBudget(nextBudget);
    setNotice({
      tone: 'success',
      text: 'Monthly spending budget saved.',
    });
  };

  const handleRemoveBudget = () => {
    skipPersistBudgetRef.current = false;
    setMonthlyBudget(null);
    setNotice({
      tone: 'info',
      text: 'Monthly spending budget removed.',
    });
  };

  const handleConfirmAction = () => {
    if (!confirmAction) return;

    if (confirmAction.type === 'delete') {
      const target = confirmAction.transaction;
      skipPersistTxRef.current = false;
      setTransactions((prev) => prev.filter((tx) => tx.id !== target.id));
      if (editingTransaction?.id === target.id) {
        setEditingTransaction(null);
      }
      setNotice({
        tone: 'info',
        text: `Deleted ${target.category} (${formatSignedINR(target.amount, target.type)}).`,
      });
    } else if (confirmAction.type === 'demo') {
      const demo = createDemoDataset(getTodayLocalDateString());
      skipPersistTxRef.current = false;
      skipPersistGoalRef.current = false;
      skipPersistBudgetRef.current = false;
      setTransactions(demo.transactions);
      setGoal(demo.goal);
      setMonthlyBudget(demo.monthlyBudget);
      setWhatIfPercent(20);
      setEditingTransaction(null);
      setFilters(INITIAL_FILTERS);
      setNotice({
        tone: 'success',
        text: "Loaded Kabir's demo profile (₹2,000 Wireless Headphones goal, ₹1,500 monthly budget, and 9 sample entries).",
      });
    } else if (confirmAction.type === 'reset') {
      clearAppStorage();
      skipPersistTxRef.current = true;
      skipPersistGoalRef.current = true;
      skipPersistBudgetRef.current = true;
      setTransactions([]);
      setGoal(null);
      setMonthlyBudget(null);
      setWhatIfPercent(20);
      setEditingTransaction(null);
      setFilters(INITIAL_FILTERS);
      setNotice({
        tone: 'info',
        text: 'All MoneyWise entries, your savings goal, and your monthly budget have been cleared from this browser.',
      });
    }

    setConfirmAction(null);
  };

  const confirmDialogConfig = (() => {
    if (!confirmAction) return null;
    if (confirmAction.type === 'delete') {
      const tx = confirmAction.transaction;
      const noteSnippet = tx.note ? ` — "${tx.note}"` : '';
      return {
        title: 'Delete this transaction?',
        description: `You are about to delete ${tx.type === 'in' ? 'Money In' : 'Money Out'}: ${tx.category} (${formatSignedINR(tx.amount, tx.type)}) on ${formatDisplayDate(tx.date)}${noteSnippet}. This cannot be undone.`,
        confirmLabel: 'Delete Entry',
        tone: 'danger' as const,
      };
    }
    if (confirmAction.type === 'demo') {
      return {
        title: 'Load demo student data?',
        description:
          'This will replace your current transactions, savings goal, and monthly budget with Kabir’s sample profile (saving ₹2,000 for wireless headphones across 9 realistic entries).',
        confirmLabel: 'Load Demo Data',
        tone: 'primary' as const,
      };
    }
    return {
      title: 'Reset all MoneyWise data?',
      description:
        'This will permanently clear all saved MoneyWise transactions, your savings goal, and your monthly budget from localStorage and return the dashboard to an empty state.',
      confirmLabel: 'Reset Everything',
      tone: 'danger' as const,
    };
  })();

  const hasAnyData = transactions.length > 0 || goal !== null || monthlyBudget !== null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      <MouseEmeraldFollower />
      <HeaderBar
        theme={theme}
        onThemeChange={handleThemeChange}
        onAddEntryClick={focusEntryForm}
      />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {notice && (
          <div
            role="status"
            data-testid="notice-banner"
            className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition-colors duration-200 ${
              notice.tone === 'success'
                ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                : 'border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {notice.tone === 'success' ? (
                <CheckCircle2
                  className="h-4 w-4 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Info
                  className="h-4 w-4 text-slate-600 dark:text-slate-400 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notification"
              className="cursor-pointer rounded-lg p-1 text-slate-500 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white active:scale-95 transition-all duration-200 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* 1. Balance, Goal, Milestones & Summary Figures */}
        <BalanceGoalHero
          summary={summary}
          goalProgress={goalProgress}
          milestones={milestonesResult.badges}
          transactionCount={transactions.length}
          onOpenGoalModal={() => setIsGoalModalOpen(true)}
        />

        {/* 2. Monthly Spending Budget & No-Spend Streak */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7">
            <MonthlyBudgetCard
              budgetStatus={monthlyBudgetStatus}
              onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
            />
          </div>
          <div className="lg:col-span-5">
            <NoSpendStreakCard streak={noSpendStreak} />
          </div>
        </div>

        {/* 3. Interactive Spending Chart & Dynamic Smart Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7">
            <SpendingChart items={spendingByCategory} totalSpent={summary.totalOut} />
          </div>
          <div className="lg:col-span-5">
            <SmartAlertsPanel
              alerts={alerts}
              onOpenGoalModal={() => setIsGoalModalOpen(true)}
            />
          </div>
        </div>

        {/* 4. What-If Savings Simulator & MoneyWise Coach */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-6">
            <WhatIfSimulatorCard
              reductionPercent={whatIfPercent}
              onReductionChange={setWhatIfPercent}
              simulation={whatIfSimulation}
            />
          </div>
          <div className="lg:col-span-6">
            <CoachCard insights={coachInsights} />
          </div>
        </div>

        {/* 5. Add/Edit Form & Saved Transaction History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <EntryForm
              editingTransaction={editingTransaction}
              currentBalance={summary.balance}
              goal={goal}
              onSaveNew={handleSaveNewEntry}
              onSaveEdit={handleSaveEditEntry}
              onCancelEdit={() => setEditingTransaction(null)}
              amountInputRef={amountInputRef}
            />
          </div>
          <div className="lg:col-span-7">
            <TransactionHistory
              allTransactionsCount={transactions.length}
              filteredTransactions={filteredTransactions}
              filters={filters}
              editingId={editingTransaction?.id ?? null}
              onFiltersChange={setFilters}
              onClearFilters={() => setFilters(INITIAL_FILTERS)}
              onEditTransaction={handleStartEdit}
              onRequestDelete={(tx) => setConfirmAction({ type: 'delete', transaction: tx })}
              onLoadDemoClick={() => setConfirmAction({ type: 'demo' })}
            />
          </div>
        </div>

        {/* 6. Demo, Reset & Local Privacy Note */}
        <WorkspaceControls
          hasData={hasAnyData}
          onRequestDemoLoad={() => setConfirmAction({ type: 'demo' })}
          onRequestReset={() => setConfirmAction({ type: 'reset' })}
        />
      </main>

      <GoalModal
        isOpen={isGoalModalOpen}
        currentGoal={goal}
        onClose={() => setIsGoalModalOpen(false)}
        onSaveGoal={handleSaveGoal}
        onRemoveGoal={handleRemoveGoal}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen}
        currentBudget={monthlyBudget}
        onClose={() => setIsBudgetModalOpen(false)}
        onSaveBudget={handleSaveBudget}
        onRemoveBudget={handleRemoveBudget}
      />

      {confirmDialogConfig && (
        <ConfirmDialog
          isOpen={true}
          title={confirmDialogConfig.title}
          description={confirmDialogConfig.description}
          confirmLabel={confirmDialogConfig.confirmLabel}
          tone={confirmDialogConfig.tone}
          onConfirm={handleConfirmAction}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
}
