import type { Category, MonthlyBudget, SavingsGoal, Transaction } from '../types/finance';
import {
  calculateDailySavingsForBalance,
  calculateGoalProgress,
  calculateSpendingByCategory,
  calculateSummary,
} from './calculations';
import {
  addDaysToLocalDate,
  diffCalendarDays,
  formatDisplayDate,
  formatMonthYear,
  getMonthKey,
  isValidCalendarDate,
  isWeekendLocalDate,
} from './dates';
import { formatINR, formatPercentage, roundCurrency } from './format';
import { parsePositiveAmount } from './validation';

export type GoalImpactPreview =
  | { kind: 'hidden' }
  | { kind: 'no-goal' }
  | { kind: 'message'; tone: 'neutral' | 'warning' | 'danger'; text: string };

export function calculateGoalImpactPreview(params: {
  currentBalance: number;
  goal: SavingsGoal | null;
  draftType: 'in' | 'out';
  draftAmountRaw: string;
  isEditing: boolean;
  todayDateStr: string;
}): GoalImpactPreview {
  const { currentBalance, goal, draftType, draftAmountRaw, isEditing, todayDateStr } = params;

  if (isEditing || draftType !== 'out') {
    return { kind: 'hidden' };
  }

  const draftAmount = parsePositiveAmount(draftAmountRaw);
  if (draftAmount === null) {
    return { kind: 'hidden' };
  }

  if (!goal || !Number.isFinite(goal.targetAmount) || goal.targetAmount <= 0) {
    return { kind: 'no-goal' };
  }

  const afterBalance = roundCurrency(currentBalance - draftAmount);
  const before = calculateDailySavingsForBalance(currentBalance, goal, todayDateStr);
  const after = calculateDailySavingsForBalance(afterBalance, goal, todayDateStr);

  if (before.kind === 'past-due' || after.kind === 'past-due') {
    if (after.kind === 'reached') {
      return {
        kind: 'message',
        tone: 'neutral',
        text: `Even after this ${formatINR(draftAmount)} expense, your balance still meets your goal target.`,
      };
    }
    const remainingAfter =
      after.kind === 'past-due'
        ? after.remainingAmount
        : roundCurrency(Math.max(goal.targetAmount - Math.max(afterBalance, 0), 0));
    return {
      kind: 'message',
      tone: 'danger',
      text: `Your goal target date has passed. This ${formatINR(draftAmount)} expense leaves ${formatINR(remainingAfter)} remaining toward your goal.`,
    };
  }

  if (before.kind === 'reached') {
    if (after.kind === 'reached') {
      return {
        kind: 'message',
        tone: 'neutral',
        text: `Your goal stays reached after this ${formatINR(draftAmount)} expense (${formatINR(after.surplus)} buffer left).`,
      };
    }
    if (after.kind === 'active') {
      return {
        kind: 'message',
        tone: 'warning',
        text: `This ${formatINR(draftAmount)} expense reduces the amount saved below your goal and sets a daily target of ${formatINR(after.dailyNeeded)}/day (${formatINR(after.remainingAmount)} left).`,
      };
    }
  }

  if (before.kind === 'active' && after.kind === 'active') {
    if (after.dailyNeeded === before.dailyNeeded) {
      return {
        kind: 'message',
        tone: 'neutral',
        text: `This ${formatINR(draftAmount)} expense keeps your daily savings target at ${formatINR(after.dailyNeeded)}/day (${formatINR(after.remainingAmount)} left).`,
      };
    }
    return {
      kind: 'message',
      tone: 'warning',
      text: `This ${formatINR(draftAmount)} expense increases your daily savings target from ${formatINR(before.dailyNeeded)}/day to ${formatINR(after.dailyNeeded)}/day.`,
    };
  }

  return { kind: 'hidden' };
}

export interface WhatIfSimulation {
  hasExpenses: boolean;
  hasRecentExpenses: boolean;
  topCategory: Category | null;
  recentWindowSpend: number;
  dailyAverageSpend: number;
  reductionPercent: number;
  estimatedMonthlySavings: number;
  timelineStatus:
    | 'no-expenses'
    | 'no-recent-expenses'
    | 'no-goal'
    | 'goal-reached'
    | 'overdue-goal'
    | 'today-target'
    | 'estimated';
  daysEarlier: number;
  currentDaysRemaining: number;
  projectedDaysNeeded: number;
}

export function calculateWhatIfSimulation(params: {
  transactions: Transaction[];
  goal: SavingsGoal | null;
  currentBalance: number;
  reductionPercent: number;
  todayDateStr: string;
}): WhatIfSimulation {
  const { transactions, goal, currentBalance, reductionPercent, todayDateStr } = params;
  const clampedPct = Math.min(Math.max(Math.round(reductionPercent), 10), 50);

  const anyExpenses = transactions.some(
    (tx) => tx.type === 'out' && Number.isFinite(tx.amount) && tx.amount > 0,
  );

  if (!anyExpenses) {
    return {
      hasExpenses: false,
      hasRecentExpenses: false,
      topCategory: null,
      recentWindowSpend: 0,
      dailyAverageSpend: 0,
      reductionPercent: clampedPct,
      estimatedMonthlySavings: 0,
      timelineStatus: 'no-expenses',
      daysEarlier: 0,
      currentDaysRemaining: 0,
      projectedDaysNeeded: 0,
    };
  }

  const windowStart = addDaysToLocalDate(todayDateStr, -29);
  const recentExpenses = transactions.filter(
    (tx) =>
      tx.type === 'out' &&
      Number.isFinite(tx.amount) &&
      tx.amount > 0 &&
      isValidCalendarDate(tx.date) &&
      tx.date >= windowStart &&
      tx.date <= todayDateStr,
  );

  const recentByCategory = calculateSpendingByCategory(recentExpenses);
  if (recentByCategory.length === 0) {
    return {
      hasExpenses: true,
      hasRecentExpenses: false,
      topCategory: null,
      recentWindowSpend: 0,
      dailyAverageSpend: 0,
      reductionPercent: clampedPct,
      estimatedMonthlySavings: 0,
      timelineStatus: 'no-recent-expenses',
      daysEarlier: 0,
      currentDaysRemaining: 0,
      projectedDaysNeeded: 0,
    };
  }

  const top = recentByCategory[0];
  const dailyAverageSpend = roundCurrency(top.amount / 30);
  const estimatedMonthlySavings = roundCurrency(top.amount * (clampedPct / 100));
  const dailyExtraSavings = (top.amount * (clampedPct / 100)) / 30;

  const goalProgress = calculateGoalProgress(currentBalance, goal);

  if (!goalProgress.hasGoal || !goal) {
    return {
      hasExpenses: true,
      hasRecentExpenses: true,
      topCategory: top.category,
      recentWindowSpend: top.amount,
      dailyAverageSpend,
      reductionPercent: clampedPct,
      estimatedMonthlySavings,
      timelineStatus: 'no-goal',
      daysEarlier: 0,
      currentDaysRemaining: 0,
      projectedDaysNeeded: 0,
    };
  }

  if (goalProgress.isReached) {
    return {
      hasExpenses: true,
      hasRecentExpenses: true,
      topCategory: top.category,
      recentWindowSpend: top.amount,
      dailyAverageSpend,
      reductionPercent: clampedPct,
      estimatedMonthlySavings,
      timelineStatus: 'goal-reached',
      daysEarlier: 0,
      currentDaysRemaining: 0,
      projectedDaysNeeded: 0,
    };
  }

  const dayDiff = diffCalendarDays(todayDateStr, goal.targetDate);
  if (dayDiff < 0) {
    return {
      hasExpenses: true,
      hasRecentExpenses: true,
      topCategory: top.category,
      recentWindowSpend: top.amount,
      dailyAverageSpend,
      reductionPercent: clampedPct,
      estimatedMonthlySavings,
      timelineStatus: 'overdue-goal',
      daysEarlier: 0,
      currentDaysRemaining: 0,
      projectedDaysNeeded: 0,
    };
  }

  if (dayDiff === 0) {
    return {
      hasExpenses: true,
      hasRecentExpenses: true,
      topCategory: top.category,
      recentWindowSpend: top.amount,
      dailyAverageSpend,
      reductionPercent: clampedPct,
      estimatedMonthlySavings,
      timelineStatus: 'today-target',
      daysEarlier: 0,
      currentDaysRemaining: 1,
      projectedDaysNeeded: 1,
    };
  }

  const baseDailyPace = goalProgress.remainingAmount / dayDiff;
  const projectedDailyPace = baseDailyPace + dailyExtraSavings;
  const projectedDaysNeeded =
    projectedDailyPace > 0 ? Math.ceil(goalProgress.remainingAmount / projectedDailyPace) : dayDiff;
  const daysEarlier = Math.max(dayDiff - projectedDaysNeeded, 0);

  return {
    hasExpenses: true,
    hasRecentExpenses: true,
    topCategory: top.category,
    recentWindowSpend: top.amount,
    dailyAverageSpend,
    reductionPercent: clampedPct,
    estimatedMonthlySavings,
    timelineStatus: 'estimated',
    daysEarlier,
    currentDaysRemaining: dayDiff,
    projectedDaysNeeded,
  };
}

export interface MonthlyBudgetStatus {
  hasBudget: boolean;
  monthLabel: string;
  limitAmount: number;
  spentThisMonth: number;
  remainingAmount: number;
  overAmount: number;
  usagePercent: number;
  progressWidthPercent: number;
  status: 'no-budget' | 'ok' | 'warning' | 'over';
}

export function calculateMonthlyBudgetStatus(
  transactions: Transaction[],
  budget: MonthlyBudget | null,
  todayDateStr: string,
): MonthlyBudgetStatus {
  const currentMonthKey = getMonthKey(todayDateStr);
  const monthLabel = formatMonthYear(todayDateStr);

  let spentSum = 0;
  for (const tx of transactions) {
    if (tx.type !== 'out' || !Number.isFinite(tx.amount) || tx.amount <= 0) continue;
    if (currentMonthKey && getMonthKey(tx.date) === currentMonthKey) {
      spentSum += tx.amount;
    }
  }
  const spentThisMonth = roundCurrency(spentSum);

  if (!budget || !Number.isFinite(budget.limitAmount) || budget.limitAmount <= 0) {
    return {
      hasBudget: false,
      monthLabel,
      limitAmount: 0,
      spentThisMonth,
      remainingAmount: 0,
      overAmount: 0,
      usagePercent: 0,
      progressWidthPercent: 0,
      status: 'no-budget',
    };
  }

  const limitAmount = roundCurrency(budget.limitAmount);
  const remainingAmount = roundCurrency(Math.max(limitAmount - spentThisMonth, 0));
  const overAmount = roundCurrency(Math.max(spentThisMonth - limitAmount, 0));
  const rawPercent = (spentThisMonth / limitAmount) * 100;
  const usagePercent = Math.round(rawPercent * 10) / 10;
  const progressWidthPercent = Math.min(Math.max(usagePercent, 0), 100);

  let status: 'ok' | 'warning' | 'over' = 'ok';
  if (rawPercent >= 100) {
    status = 'over';
  } else if (rawPercent >= 80) {
    status = 'warning';
  }

  return {
    hasBudget: true,
    monthLabel,
    limitAmount,
    spentThisMonth,
    remainingAmount,
    overAmount,
    usagePercent,
    progressWidthPercent,
    status,
  };
}

export interface NoSpendStreakResult {
  streakDays: number;
  status: 'no-history' | 'active';
  spentToday: boolean;
  countedFromDate: string | null;
  lastSpendDate: string | null;
}

/**
 * Counts consecutive local calendar days without a Money Out transaction.
 * - Counts backward from today if no spending occurred today, or from yesterday if spending occurred today.
 * - Stops at the first Money Out day or before the earliest valid, non-future transaction date.
 * - Ignores Money In breaks, invalid dates, and future-dated transactions.
 * - Returns 0 when there is no valid non-future history.
 */
export function calculateNoSpendStreak(
  transactions: Transaction[],
  todayDateStr: string,
): NoSpendStreakResult {
  if (!isValidCalendarDate(todayDateStr)) {
    return {
      streakDays: 0,
      status: 'no-history',
      spentToday: false,
      countedFromDate: null,
      lastSpendDate: null,
    };
  }

  const spendDates = new Set<string>();
  let earliestActivityDate: string | null = null;
  let latestSpendDate: string | null = null;

  for (const tx of transactions) {
    if (!isValidCalendarDate(tx.date) || !Number.isFinite(tx.amount) || tx.amount <= 0) continue;
    if (tx.date > todayDateStr) continue; // Ignore future-dated entries safely

    if (earliestActivityDate === null || tx.date < earliestActivityDate) {
      earliestActivityDate = tx.date;
    }

    if (tx.type === 'out') {
      spendDates.add(tx.date);
      if (latestSpendDate === null || tx.date > latestSpendDate) {
        latestSpendDate = tx.date;
      }
    }
  }

  if (earliestActivityDate === null) {
    return {
      streakDays: 0,
      status: 'no-history',
      spentToday: false,
      countedFromDate: null,
      lastSpendDate: null,
    };
  }

  const spentToday = spendDates.has(todayDateStr);
  const startDate = spentToday ? addDaysToLocalDate(todayDateStr, -1) : todayDateStr;
  let cursor = startDate;
  let streakDays = 0;

  if (startDate >= earliestActivityDate) {
    const maxDays = Math.max(diffCalendarDays(earliestActivityDate, startDate) + 1, 0);
    for (let i = 0; i < maxDays; i += 1) {
      if (cursor < earliestActivityDate || spendDates.has(cursor)) {
        break;
      }
      streakDays += 1;
      cursor = addDaysToLocalDate(cursor, -1);
    }
  }

  return {
    streakDays,
    status: 'active',
    spentToday,
    countedFromDate: startDate,
    lastSpendDate: latestSpendDate,
  };
}

export interface MilestoneBadge {
  threshold: 25 | 50 | 75 | 100;
  label: string;
  caption: string;
  unlocked: boolean;
}

export function calculateMilestoneBadges(
  balance: number,
  goal: SavingsGoal | null,
): { hasGoal: boolean; progressPercent: number; badges: MilestoneBadge[] } {
  const progress = calculateGoalProgress(balance, goal);
  const thresholds: Array<{ threshold: 25 | 50 | 75 | 100; caption: string }> = [
    { threshold: 25, caption: 'First quarter' },
    { threshold: 50, caption: 'Halfway there' },
    { threshold: 75, caption: 'Almost funded' },
    { threshold: 100, caption: 'Goal reached' },
  ];

  const badges: MilestoneBadge[] = thresholds.map(({ threshold, caption }) => ({
    threshold,
    label: `${threshold}%`,
    caption,
    unlocked: progress.hasGoal && progress.progressPercent >= threshold,
  }));

  return {
    hasGoal: progress.hasGoal,
    progressPercent: progress.progressPercent,
    badges,
  };
}

export interface CoachInsight {
  id: 'top-drain' | 'weekend-pattern' | 'goal-pacing' | 'positive-reinforcement';
  title: string;
  message: string;
  tone: 'neutral' | 'positive' | 'attention';
}

export function calculateCoachInsights(params: {
  transactions: Transaction[];
  goal: SavingsGoal | null;
  todayDateStr: string;
}): CoachInsight[] {
  const { transactions, goal, todayDateStr } = params;
  const summary = calculateSummary(transactions);
  const goalProgress = calculateGoalProgress(summary.balance, goal);
  const dailyAlert = calculateDailySavingsForBalance(summary.balance, goal, todayDateStr);
  const streak = calculateNoSpendStreak(transactions, todayDateStr);

  const windowStart = addDaysToLocalDate(todayDateStr, -29);
  const recentExpenses = transactions.filter(
    (tx) =>
      tx.type === 'out' &&
      Number.isFinite(tx.amount) &&
      tx.amount > 0 &&
      isValidCalendarDate(tx.date) &&
      tx.date >= windowStart &&
      tx.date <= todayDateStr,
  );

  const insights: CoachInsight[] = [];

  // 1. Top expense drain (last 30 days)
  const recentByCategory = calculateSpendingByCategory(recentExpenses);
  if (recentByCategory.length > 0) {
    const top = recentByCategory[0];
    insights.push({
      id: 'top-drain',
      title: 'Top Expense Category (Last 30 Days)',
      message: `${top.category} leads your recent spending at ${formatINR(top.amount)} (${formatPercentage(top.percentage)} of the last 30 days).`,
      tone: 'neutral',
    });
  }

  // 2. Weekend vs. weekday pattern (only when >= 2 active weekend spend days AND >= 2 active weekday spend days)
  const weekendDailyTotals = new Map<string, number>();
  const weekdayDailyTotals = new Map<string, number>();

  for (const tx of recentExpenses) {
    const map = isWeekendLocalDate(tx.date) ? weekendDailyTotals : weekdayDailyTotals;
    map.set(tx.date, (map.get(tx.date) ?? 0) + tx.amount);
  }

  if (weekendDailyTotals.size >= 2 && weekdayDailyTotals.size >= 2) {
    const weekendAvg = roundCurrency(
      Array.from(weekendDailyTotals.values()).reduce((a, b) => a + b, 0) / weekendDailyTotals.size,
    );
    const weekdayAvg = roundCurrency(
      Array.from(weekdayDailyTotals.values()).reduce((a, b) => a + b, 0) / weekdayDailyTotals.size,
    );

    if (weekendAvg > 0 && weekdayAvg > 0) {
      const ratio = weekendAvg / weekdayAvg;
      if (ratio >= 1.1) {
        insights.push({
          id: 'weekend-pattern',
          title: 'Weekend vs. Weekday Pattern',
          message: `Over the last 30 days, active weekend spending days averaged ${formatINR(weekendAvg)} compared to ${formatINR(weekdayAvg)} on weekday spending days.`,
          tone: 'neutral',
        });
      } else if (ratio <= 0.9) {
        insights.push({
          id: 'weekend-pattern',
          title: 'Weekend vs. Weekday Pattern',
          message: `Over the last 30 days, active weekday spending days averaged ${formatINR(weekdayAvg)} compared to ${formatINR(weekendAvg)} on weekend spending days.`,
          tone: 'neutral',
        });
      } else {
        insights.push({
          id: 'weekend-pattern',
          title: 'Weekend vs. Weekday Pattern',
          message: `Your recent spending is steady across the week, averaging ${formatINR(weekendAvg)} on weekend days and ${formatINR(weekdayAvg)} on weekdays when you spend.`,
          tone: 'neutral',
        });
      }
    }
  }

  // 3. Goal pacing (when a goal is set)
  if (goalProgress.hasGoal && goal) {
    if (dailyAlert.kind === 'reached') {
      insights.push({
        id: 'goal-pacing',
        title: 'Goal Pacing',
        message: `You've saved ${formatINR(summary.balance)} toward ${goal.label ?? 'your goal'}—your ${formatINR(goal.targetAmount)} target is funded.`,
        tone: 'positive',
      });
    } else if (dailyAlert.kind === 'past-due') {
      insights.push({
        id: 'goal-pacing',
        title: 'Goal Pacing',
        message: `Your target date (${formatDisplayDate(goal.targetDate)}) has passed with ${formatINR(dailyAlert.remainingAmount)} left—consider setting a fresh target date.`,
        tone: 'attention',
      });
    } else if (dailyAlert.kind === 'active') {
      insights.push({
        id: 'goal-pacing',
        title: 'Goal Pacing',
        message: `You're ${formatPercentage(goalProgress.progressPercent)} toward ${goal.label ?? 'your goal'}. Setting aside ${formatINR(dailyAlert.dailyNeeded)}/day keeps you on schedule for ${formatDisplayDate(goal.targetDate)}.`,
        tone: goalProgress.isNegativeBalance ? 'attention' : 'neutral',
      });
    }
  }

  // 4. Positive reinforcement (when genuinely supported by recorded numbers)
  if (insights.length < 3) {
    if (streak.status === 'active' && streak.streakDays >= 2) {
      insights.push({
        id: 'positive-reinforcement',
        title: 'Consistent Streak',
        message: `You've gone ${streak.streakDays} consecutive days without a Money Out entry, protecting your balance.`,
        tone: 'positive',
      });
    } else if (summary.totalIn > 0 && summary.balance > 0) {
      const savingsRate = Math.round((summary.balance / summary.totalIn) * 100);
      if (savingsRate >= 20) {
        insights.push({
          id: 'positive-reinforcement',
          title: 'Healthy Retention',
          message: `You've kept ${formatINR(summary.balance)} (${savingsRate}% of total money received) as available savings.`,
          tone: 'positive',
        });
      }
    }
  }

  return insights.slice(0, 3);
}
