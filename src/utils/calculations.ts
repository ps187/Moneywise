import {
  CATEGORIES,
  type Category,
  type FilterState,
  type SavingsGoal,
  type Transaction,
} from '../types/finance';
import { diffCalendarDays, isValidCalendarDate } from './dates';
import { roundCurrency } from './format';

export interface FinancialSummary {
  totalIn: number;
  totalOut: number;
  balance: number;
}

export interface CategorySpendItem {
  category: Category;
  amount: number;
  percentage: number;
}

export interface GoalProgress {
  hasGoal: boolean;
  targetAmount: number;
  targetDate: string;
  label?: string;
  progressRatio: number; // 0..1
  progressPercent: number; // 0..100
  remainingAmount: number;
  isReached: boolean;
  isNegativeBalance: boolean;
}

export type DailySavingsAlert =
  | { kind: 'no-goal' }
  | { kind: 'reached'; surplus: number }
  | { kind: 'past-due'; remainingAmount: number; targetDate: string }
  | {
      kind: 'active';
      dailyNeeded: number;
      daysRemaining: number;
      remainingAmount: number;
      isToday: boolean;
    };

export type TopCategoryAlert =
  | { kind: 'no-expenses' }
  | {
      kind: 'top-category';
      category: Category;
      amount: number;
      totalOut: number;
      percentage: number;
    };

export interface SmartAlerts {
  dailySavings: DailySavingsAlert;
  topSpending: TopCategoryAlert;
}

/**
 * Stable newest-first transaction ordering:
 * 1. Date descending (YYYY-MM-DD lexical order equals chronological order)
 * 2. Creation timestamp descending (stable secondary sort for equal dates)
 * 3. ID descending (deterministic final tie-breaker)
 */
export function sortTransactionsNewestFirst(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    if (a.createdAt !== b.createdAt) {
      return b.createdAt - a.createdAt;
    }
    return b.id.localeCompare(a.id);
  });
}

export function isDateRangeInverted(startDate: string, endDate: string): boolean {
  if (!startDate || !endDate) return false;
  if (!isValidCalendarDate(startDate) || !isValidCalendarDate(endDate)) return false;
  return startDate > endDate;
}

export function filterTransactions(
  transactions: Transaction[],
  filters: FilterState,
): Transaction[] {
  if (isDateRangeInverted(filters.startDate, filters.endDate)) {
    return [];
  }

  const normalizedQuery = filters.query.trim().toLowerCase();

  return transactions.filter((tx) => {
    if (filters.category !== 'All' && tx.category !== filters.category) {
      return false;
    }
    if (filters.startDate && isValidCalendarDate(filters.startDate) && tx.date < filters.startDate) {
      return false;
    }
    if (filters.endDate && isValidCalendarDate(filters.endDate) && tx.date > filters.endDate) {
      return false;
    }
    if (normalizedQuery) {
      const catMatch = tx.category.toLowerCase().includes(normalizedQuery);
      const noteMatch = (tx.note ?? '').toLowerCase().includes(normalizedQuery);
      if (!catMatch && !noteMatch) {
        return false;
      }
    }
    return true;
  });
}

export function calculateSummary(transactions: Transaction[]): FinancialSummary {
  let totalIn = 0;
  let totalOut = 0;

  for (const tx of transactions) {
    if (!Number.isFinite(tx.amount) || tx.amount <= 0) continue;
    if (tx.type === 'in') {
      totalIn += tx.amount;
    } else {
      totalOut += tx.amount;
    }
  }

  const safeIn = roundCurrency(totalIn);
  const safeOut = roundCurrency(totalOut);
  return {
    totalIn: safeIn,
    totalOut: safeOut,
    balance: roundCurrency(safeIn - safeOut),
  };
}

export function calculateSpendingByCategory(transactions: Transaction[]): CategorySpendItem[] {
  const totals = new Map<Category, number>();
  for (const category of CATEGORIES) {
    totals.set(category, 0);
  }

  let totalOut = 0;
  for (const tx of transactions) {
    if (tx.type !== 'out' || !Number.isFinite(tx.amount) || tx.amount <= 0) continue;
    const prev = totals.get(tx.category) ?? 0;
    totals.set(tx.category, prev + tx.amount);
    totalOut += tx.amount;
  }

  const safeTotalOut = roundCurrency(totalOut);
  const categoryOrder = new Map<Category, number>(CATEGORIES.map((c, idx) => [c, idx]));

  const items: CategorySpendItem[] = CATEGORIES.map((category) => {
    const amount = roundCurrency(totals.get(category) ?? 0);
    const percentage = safeTotalOut > 0 ? (amount / safeTotalOut) * 100 : 0;
    return {
      category,
      amount,
      percentage,
    };
  }).filter((item) => item.amount > 0);

  items.sort((a, b) => {
    if (b.amount !== a.amount) {
      return b.amount - a.amount;
    }
    return (categoryOrder.get(a.category) ?? 0) - (categoryOrder.get(b.category) ?? 0);
  });

  return items;
}

export function calculateGoalProgress(
  balance: number,
  goal: SavingsGoal | null,
): GoalProgress {
  if (!goal || !Number.isFinite(goal.targetAmount) || goal.targetAmount <= 0) {
    return {
      hasGoal: false,
      targetAmount: 0,
      targetDate: '',
      progressRatio: 0,
      progressPercent: 0,
      remainingAmount: 0,
      isReached: false,
      isNegativeBalance: balance < 0,
    };
  }

  const targetAmount = roundCurrency(goal.targetAmount);
  const safeBalance = Number.isFinite(balance) ? roundCurrency(balance) : 0;
  const rawRatio = safeBalance / targetAmount;
  const progressRatio = Math.min(Math.max(rawRatio, 0), 1);
  const remainingAmount = roundCurrency(Math.max(targetAmount - Math.max(safeBalance, 0), 0));

  return {
    hasGoal: true,
    targetAmount,
    targetDate: goal.targetDate,
    label: goal.label,
    progressRatio,
    progressPercent: Math.round(progressRatio * 1000) / 10,
    remainingAmount,
    isReached: safeBalance >= targetAmount,
    isNegativeBalance: safeBalance < 0,
  };
}

export function calculateDailySavingsForBalance(
  balance: number,
  goal: SavingsGoal | null,
  todayDateStr: string,
): DailySavingsAlert {
  const goalProgress = calculateGoalProgress(balance, goal);
  const safeBalance = Number.isFinite(balance) ? roundCurrency(balance) : 0;

  if (!goalProgress.hasGoal || !goal) {
    return { kind: 'no-goal' };
  }
  if (goalProgress.isReached) {
    return {
      kind: 'reached',
      surplus: roundCurrency(Math.max(safeBalance - goalProgress.targetAmount, 0)),
    };
  }

  const dayDiff = diffCalendarDays(todayDateStr, goal.targetDate);
  if (dayDiff < 0) {
    return {
      kind: 'past-due',
      remainingAmount: goalProgress.remainingAmount,
      targetDate: goal.targetDate,
    };
  }

  // Target date counts as the final day, with a minimum of 1 day when target date is today.
  const daysRemaining = Math.max(dayDiff, 1);
  const dailyNeeded = Math.ceil(goalProgress.remainingAmount / daysRemaining);
  return {
    kind: 'active',
    dailyNeeded,
    daysRemaining,
    remainingAmount: goalProgress.remainingAmount,
    isToday: dayDiff === 0,
  };
}

export function calculateAlerts(
  transactions: Transaction[],
  goal: SavingsGoal | null,
  todayDateStr: string,
): SmartAlerts {
  const summary = calculateSummary(transactions);
  const spending = calculateSpendingByCategory(transactions);
  const dailySavings = calculateDailySavingsForBalance(summary.balance, goal, todayDateStr);

  let topSpending: TopCategoryAlert;
  if (summary.totalOut <= 0 || spending.length === 0) {
    topSpending = { kind: 'no-expenses' };
  } else {
    const top = spending[0];
    topSpending = {
      kind: 'top-category',
      category: top.category,
      amount: top.amount,
      totalOut: summary.totalOut,
      percentage: top.percentage,
    };
  }

  return { dailySavings, topSpending };
}

