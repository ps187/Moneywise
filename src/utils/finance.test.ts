import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysToLocalDate,
  diffCalendarDays,
  formatDisplayDate,
  getMonthKey,
  isValidCalendarDate,
  isWeekendLocalDate,
} from './dates';
import { formatINR, formatSignedINR } from './format';
import {
  calculateAlerts,
  calculateGoalProgress,
  calculateSpendingByCategory,
  calculateSummary,
  filterTransactions,
  sortTransactionsNewestFirst,
} from './calculations';
import {
  calculateCoachInsights,
  calculateGoalImpactPreview,
  calculateMilestoneBadges,
  calculateMonthlyBudgetStatus,
  calculateNoSpendStreak,
  calculateWhatIfSimulation,
} from './phase2Calculations';
import {
  validateFilterDateRange,
  validateGoalInput,
  validateMonthlyBudgetInput,
  validateTransactionInput,
} from './validation';
import {
  clearAppStorage,
  loadPersistedState,
  saveGoal,
  saveMonthlyBudget,
  saveTransactions,
  STORAGE_KEYS,
  type StorageLike,
} from './storage';
import { getStoredTheme, resolveInitialTheme, saveTheme } from './theme';
import { createDemoDataset } from './demoData';
import type { Transaction } from '../types/finance';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, val) => {
      store.set(key, val);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

test('calendar date validation rejects impossible normalized dates', () => {
  assert.equal(isValidCalendarDate('2026-12-10'), true);
  assert.equal(isValidCalendarDate('2024-02-29'), true);
  assert.equal(isValidCalendarDate('2025-02-29'), false);
  assert.equal(isValidCalendarDate('2026-02-30'), false);
  assert.equal(isValidCalendarDate('2026-04-31'), false);
  assert.equal(isValidCalendarDate('2026-13-01'), false);
  assert.equal(isValidCalendarDate('not-a-date'), false);
});

test('local date math avoids timezone shifts and identifies months/weekends', () => {
  assert.equal(diffCalendarDays('2026-12-10', '2026-12-22'), 12);
  assert.equal(diffCalendarDays('2026-12-10', '2026-12-10'), 0);
  assert.equal(diffCalendarDays('2026-12-10', '2026-12-08'), -2);
  assert.equal(addDaysToLocalDate('2026-12-30', 3), '2027-01-02');
  assert.match(formatDisplayDate('2026-12-10'), /10/);
  assert.equal(formatDisplayDate('2026-02-30'), 'Unknown date');
  assert.equal(getMonthKey('2026-12-12'), '2026-12');
  assert.equal(isWeekendLocalDate('2026-12-12'), true); // Saturday
  assert.equal(isWeekendLocalDate('2026-12-13'), true); // Sunday
  assert.equal(isWeekendLocalDate('2026-12-14'), false); // Monday
});

test('Indian Rupee formatting handles grouping, negatives, and invalid values', () => {
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.equal(formatINR(-450), '-₹450');
  assert.equal(formatINR(125.5), '₹125.50');
  assert.equal(formatINR(Number.NaN), '₹0');
  assert.equal(formatINR(Number.POSITIVE_INFINITY), '₹0');
  assert.equal(formatSignedINR(500, 'in'), '+₹500');
  assert.equal(formatSignedINR(500, 'out'), '-₹500');
});

test('transaction, goal, budget, and filter validations', () => {
  const invalid = validateTransactionInput({
    date: '2026-02-30',
    type: 'out',
    category: 'Food & Snacks',
    amount: '0',
    note: 'Snack',
  });
  assert.ok(invalid.errors.date);
  assert.ok(invalid.errors.amount);
  assert.equal(invalid.validData, undefined);

  const badInput = validateTransactionInput({
    date: '',
    dateBadInput: true,
    type: 'in',
    category: 'Pocket Money',
    amount: '500',
  });
  assert.ok(badInput.errors.date);

  const valid = validateTransactionInput({
    date: '2026-12-10',
    type: 'out',
    category: 'Books',
    amount: '340',
    note: '  Physics notebook  ',
  });
  assert.deepEqual(valid.errors, {});
  assert.deepEqual(valid.validData, {
    date: '2026-12-10',
    type: 'out',
    category: 'Books',
    amount: 340,
    note: 'Physics notebook',
  });

  const badGoal = validateGoalInput({ targetAmount: '-100', targetDate: '2026-04-31' });
  assert.ok(badGoal.errors.targetAmount);
  assert.ok(badGoal.errors.targetDate);

  const badBudget = validateMonthlyBudgetInput('0');
  assert.ok(badBudget.errors.limitAmount);
  const okBudget = validateMonthlyBudgetInput('1500');
  assert.deepEqual(okBudget.validData, { limitAmount: 1500 });

  assert.equal(validateFilterDateRange('2026-12-12', '2026-12-10'), 'Start date cannot be after end date.');
  assert.equal(validateFilterDateRange('2026-12-10', '2026-12-12'), null);
});

test('calculations, negative balance goal progress, and alerts edge cases', () => {
  const txs: Transaction[] = [
    { id: '1', date: '2026-12-08', type: 'in', category: 'Pocket Money', amount: 500, createdAt: 1 },
    { id: '2', date: '2026-12-09', type: 'out', category: 'Travel', amount: 300, createdAt: 2 },
    { id: '3', date: '2026-12-09', type: 'out', category: 'Food & Snacks', amount: 300, createdAt: 3 },
  ];

  const summary = calculateSummary(txs);
  assert.deepEqual(summary, { totalIn: 500, totalOut: 600, balance: -100 });

  const progress = calculateGoalProgress(summary.balance, { targetAmount: 1000, targetDate: '2026-12-15' });
  assert.equal(progress.progressRatio, 0);
  assert.equal(progress.isNegativeBalance, true);
  assert.equal(progress.remainingAmount, 1000);

  const spending = calculateSpendingByCategory(txs);
  assert.equal(spending[0].category, 'Food & Snacks');
  assert.equal(spending[0].percentage, 50);

  const todayAlerts = calculateAlerts(txs, { targetAmount: 1000, targetDate: '2026-12-10' }, '2026-12-10');
  assert.equal(todayAlerts.dailySavings.kind, 'active');
  if (todayAlerts.dailySavings.kind === 'active') {
    assert.equal(todayAlerts.dailySavings.daysRemaining, 1);
    assert.equal(todayAlerts.dailySavings.dailyNeeded, 1000);
  }

  const pastAlerts = calculateAlerts(txs, { targetAmount: 1000, targetDate: '2026-12-09' }, '2026-12-10');
  assert.equal(pastAlerts.dailySavings.kind, 'past-due');

  const reachedAlerts = calculateAlerts(
    [{ id: '10', date: '2026-12-10', type: 'in', category: 'Pocket Money', amount: 1500, createdAt: 10 }],
    { targetAmount: 1000, targetDate: '2026-12-20' },
    '2026-12-10',
  );
  assert.equal(reachedAlerts.dailySavings.kind, 'reached');
  assert.equal(reachedAlerts.topSpending.kind, 'no-expenses');
});

test('Phase 2: live goal impact preview covers active, reached, past-due, no-goal, and hidden states', () => {
  const hiddenIn = calculateGoalImpactPreview({
    currentBalance: 1000,
    goal: { targetAmount: 2000, targetDate: '2026-12-22' },
    draftType: 'in',
    draftAmountRaw: '300',
    isEditing: false,
    todayDateStr: '2026-12-12',
  });
  assert.equal(hiddenIn.kind, 'hidden');

  const hiddenEdit = calculateGoalImpactPreview({
    currentBalance: 1000,
    goal: { targetAmount: 2000, targetDate: '2026-12-22' },
    draftType: 'out',
    draftAmountRaw: '300',
    isEditing: true,
    todayDateStr: '2026-12-12',
  });
  assert.equal(hiddenEdit.kind, 'hidden');

  const noGoal = calculateGoalImpactPreview({
    currentBalance: 1000,
    goal: null,
    draftType: 'out',
    draftAmountRaw: '300',
    isEditing: false,
    todayDateStr: '2026-12-12',
  });
  assert.equal(noGoal.kind, 'no-goal');

  const activeIncrease = calculateGoalImpactPreview({
    currentBalance: 1450,
    goal: { targetAmount: 2000, targetDate: '2026-12-22' }, // 10 days -> before 55/day, after -300 = 850/10 = 85/day
    draftType: 'out',
    draftAmountRaw: '300',
    isEditing: false,
    todayDateStr: '2026-12-12',
  });
  assert.equal(activeIncrease.kind, 'message');
  if (activeIncrease.kind === 'message') {
    assert.match(activeIncrease.text, /₹55\/day to ₹85\/day/);
  }

  const dropsFromReached = calculateGoalImpactPreview({
    currentBalance: 2100,
    goal: { targetAmount: 2000, targetDate: '2026-12-22' },
    draftType: 'out',
    draftAmountRaw: '300',
    isEditing: false,
    todayDateStr: '2026-12-12',
  });
  assert.equal(dropsFromReached.kind, 'message');
  if (dropsFromReached.kind === 'message') {
    assert.match(dropsFromReached.text, /below your goal/);
    assert.match(dropsFromReached.text, /₹20\/day/);
  }

  const overdue = calculateGoalImpactPreview({
    currentBalance: 1000,
    goal: { targetAmount: 2000, targetDate: '2026-12-10' },
    draftType: 'out',
    draftAmountRaw: '200',
    isEditing: false,
    todayDateStr: '2026-12-12',
  });
  assert.equal(overdue.kind, 'message');
  if (overdue.kind === 'message') {
    assert.match(overdue.text, /target date has passed/i);
    assert.match(overdue.text, /₹1,200/);
  }
});

test('Phase 2: monthly budget totals exclude Money In and detect 80% and 100% thresholds', () => {
  const txs: Transaction[] = [
    { id: '1', date: '2026-12-01', type: 'in', category: 'Pocket Money', amount: 3000, createdAt: 1 },
    { id: '2', date: '2026-11-28', type: 'out', category: 'Food & Snacks', amount: 900, createdAt: 2 }, // previous month
    { id: '3', date: '2026-12-05', type: 'out', category: 'Food & Snacks', amount: 800, createdAt: 3 },
  ];

  const warn = calculateMonthlyBudgetStatus(txs, { limitAmount: 1000 }, '2026-12-12');
  assert.equal(warn.spentThisMonth, 800);
  assert.equal(warn.remainingAmount, 200);
  assert.equal(warn.status, 'warning'); // exactly 80%

  const over = calculateMonthlyBudgetStatus(
    [...txs, { id: '4', date: '2026-12-10', type: 'out', category: 'Books', amount: 350, createdAt: 4 }],
    { limitAmount: 1000 },
    '2026-12-12',
  );
  assert.equal(over.spentThisMonth, 1150);
  assert.equal(over.overAmount, 150);
  assert.equal(over.status, 'over');
});

test('Phase 2: no-spend streak respects history bounds, ignores Money In/future/invalid dates, and avoids 3650 bug', () => {
  // 1. No transactions -> 0 days
  assert.equal(calculateNoSpendStreak([], '2026-12-12').streakDays, 0);

  // 2. First and only transaction is Money Out today -> 0 days (regression for 3650-day bug)
  const onlyOutToday: Transaction[] = [
    { id: '1', date: '2026-12-12', type: 'out', category: 'Food & Snacks', amount: 120, createdAt: 1 },
  ];
  const outTodayStreak = calculateNoSpendStreak(onlyOutToday, '2026-12-12');
  assert.equal(outTodayStreak.streakDays, 0);
  assert.equal(outTodayStreak.spentToday, true);

  // Coach must never show a 3650-day streak when only Money Out today exists
  const coachOnlyOutToday = calculateCoachInsights({
    transactions: onlyOutToday,
    goal: null,
    todayDateStr: '2026-12-12',
  });
  assert.equal(coachOnlyOutToday.some((i) => i.id === 'positive-reinforcement'), false);
  assert.equal(coachOnlyOutToday.some((i) => i.message.includes('3650')), false);

  // 3. First and only transaction is Money In today -> bounded 1 day (not unbounded)
  const onlyInToday: Transaction[] = [
    { id: '1', date: '2026-12-12', type: 'in', category: 'Pocket Money', amount: 500, createdAt: 1 },
  ];
  const inTodayStreak = calculateNoSpendStreak(onlyInToday, '2026-12-12');
  assert.equal(inTodayStreak.streakDays, 1);
  assert.equal(inTodayStreak.spentToday, false);

  // 4. Money Out today and earlier Money In history exists -> counts from yesterday, bounded by earliest history
  const inEarlierOutToday: Transaction[] = [
    { id: '1', date: '2026-12-09', type: 'in', category: 'Pocket Money', amount: 1000, createdAt: 1 },
    { id: '2', date: '2026-12-12', type: 'out', category: 'Food & Snacks', amount: 150, createdAt: 2 },
  ];
  const boundedByIn = calculateNoSpendStreak(inEarlierOutToday, '2026-12-12');
  assert.equal(boundedByIn.streakDays, 3); // Dec 11, Dec 10, Dec 9 (stops before Dec 9)
  assert.equal(boundedByIn.spentToday, true);

  // Money Out today AND Money Out 3 days ago -> counts from yesterday (-1, -2) => 2 days
  const outEarlierAndToday: Transaction[] = [
    { id: '1', date: '2026-12-09', type: 'out', category: 'Food & Snacks', amount: 100, createdAt: 1 },
    { id: '2', date: '2026-12-12', type: 'out', category: 'Books', amount: 80, createdAt: 2 },
  ];
  const boundedByOut = calculateNoSpendStreak(outEarlierAndToday, '2026-12-12');
  assert.equal(boundedByOut.streakDays, 2);
  assert.equal(boundedByOut.spentToday, true);

  // 5. Money Out yesterday and a later Money In today -> 1 day
  const outYesterdayInToday: Transaction[] = [
    { id: '1', date: '2026-12-11', type: 'out', category: 'Travel', amount: 60, createdAt: 1 },
    { id: '2', date: '2026-12-12', type: 'in', category: 'Pocket Money', amount: 200, createdAt: 2 },
  ];
  const yesterdayOutResult = calculateNoSpendStreak(outYesterdayInToday, '2026-12-12');
  assert.equal(yesterdayOutResult.streakDays, 1);
  assert.equal(yesterdayOutResult.spentToday, false);

  // 6. Earlier Money Out followed by several no-spend days -> correct bounded count
  const multiNoSpendDays: Transaction[] = [
    { id: '1', date: '2026-12-08', type: 'out', category: 'Travel', amount: 90, createdAt: 1 },
    { id: '2', date: '2026-12-10', type: 'in', category: 'Pocket Money', amount: 300, createdAt: 2 },
  ];
  assert.equal(calculateNoSpendStreak(multiNoSpendDays, '2026-12-12').streakDays, 4); // Dec 12, 11, 10, 9

  // 7. Future-dated entries and invalid dates do not extend or break the streak
  const withFutureAndInvalid: Transaction[] = [
    { id: '1', date: '2026-12-09', type: 'out', category: 'Food & Snacks', amount: 100, createdAt: 1 },
    { id: '2', date: '2026-12-12', type: 'in', category: 'Pocket Money', amount: 500, createdAt: 2 },
    { id: '3', date: '2026-12-15', type: 'out', category: 'Travel', amount: 50, createdAt: 3 }, // future
    { id: '4', date: '2026-02-30', type: 'out', category: 'Other', amount: 40, createdAt: 4 }, // invalid calendar date
  ];
  assert.equal(calculateNoSpendStreak(withFutureAndInvalid, '2026-12-12').streakDays, 3); // Dec 12, 11, 10

  // Future-only transactions -> 0 days
  const onlyFuture: Transaction[] = [
    { id: '1', date: '2026-12-14', type: 'in', category: 'Pocket Money', amount: 200, createdAt: 1 },
  ];
  assert.equal(calculateNoSpendStreak(onlyFuture, '2026-12-12').streakDays, 0);
});

test('Phase 2: milestone badges, What-If simulator, and rule-based Coach', () => {
  const badgesNeg = calculateMilestoneBadges(-200, { targetAmount: 2000, targetDate: '2026-12-24' });
  assert.equal(badgesNeg.progressPercent, 0);
  assert.equal(badgesNeg.badges.every((b) => !b.unlocked), true);

  const badgesMid = calculateMilestoneBadges(1410, { targetAmount: 2000, targetDate: '2026-12-24' });
  assert.deepEqual(
    badgesMid.badges.map((b) => b.unlocked),
    [true, true, false, false],
  );

  const demo = createDemoDataset('2026-12-12');
  const sorted = sortTransactionsNewestFirst(demo.transactions);
  assert.equal(sorted[0].date, '2026-12-12');
  assert.equal(sorted[0].id, 'demo-kabir-8');

  const sim = calculateWhatIfSimulation({
    transactions: demo.transactions,
    goal: demo.goal,
    currentBalance: 1410,
    reductionPercent: 20,
    todayDateStr: '2026-12-12',
  });
  assert.equal(sim.hasExpenses, true);
  assert.equal(sim.topCategory, 'Food & Snacks');
  assert.equal(sim.estimatedMonthlySavings, 90); // 20% of 450
  assert.equal(sim.timelineStatus, 'estimated');

  const insights = calculateCoachInsights({
    transactions: demo.transactions,
    goal: demo.goal,
    todayDateStr: '2026-12-12',
  });
  assert.equal(insights.length, 3);
  assert.ok(insights.some((i) => i.id === 'weekend-pattern'));
  assert.ok(insights.some((i) => i.id === 'goal-pacing'));
});

test('filtering and Phase 1 + Phase 2 localStorage recovery and reset isolation', () => {
  const demo = createDemoDataset('2026-12-12');
  const sorted = sortTransactionsNewestFirst(demo.transactions);
  const filtered = filterTransactions(sorted, {
    category: 'Food & Snacks',
    startDate: '',
    endDate: '',
    query: 'samosa',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'demo-kabir-7');

  const inverted = filterTransactions(sorted, {
    category: 'All',
    startDate: '2026-12-15',
    endDate: '2026-12-10',
    query: '',
  });
  assert.equal(inverted.length, 0);

  const storage = createMemoryStorage({
    'unrelated:key': 'keep-me',
    [STORAGE_KEYS.transactions]: '{corrupted-json',
    [STORAGE_KEYS.goal]: JSON.stringify({ targetAmount: -50, targetDate: '2026-02-30' }),
    [STORAGE_KEYS.monthlyBudget]: JSON.stringify({ limitAmount: -10 }),
  });

  const loaded = loadPersistedState(storage);
  assert.equal(loaded.recovered, true);
  assert.deepEqual(loaded.transactions, []);
  assert.equal(loaded.goal, null);
  assert.equal(loaded.monthlyBudget, null);
  assert.equal(storage.getItem('unrelated:key'), 'keep-me');

  saveTransactions(demo.transactions, storage);
  saveGoal(demo.goal, storage);
  saveMonthlyBudget(demo.monthlyBudget, storage);
  const reloaded = loadPersistedState(storage);
  assert.equal(reloaded.recovered, false);
  assert.equal(reloaded.transactions.length, demo.transactions.length);
  assert.equal(reloaded.goal?.targetAmount, 2000);
  assert.equal(reloaded.monthlyBudget?.limitAmount, 1500);

  clearAppStorage(storage);
  assert.equal(storage.getItem('unrelated:key'), 'keep-me');
  assert.equal(storage.getItem(STORAGE_KEYS.transactions), null);
  assert.equal(storage.getItem(STORAGE_KEYS.goal), null);
  assert.equal(storage.getItem(STORAGE_KEYS.monthlyBudget), null);
});

test('theme selection persists in namespaced key, defaults to system preference, and leaves financial data untouched', () => {
  const emptyStorage = createMemoryStorage();
  assert.equal(getStoredTheme(emptyStorage), null);
  assert.equal(resolveInitialTheme(emptyStorage, false), 'light');
  assert.equal(resolveInitialTheme(emptyStorage, true), 'dark');

  // Invalid stored value falls back cleanly to system preference
  const corruptStorage = createMemoryStorage({ [STORAGE_KEYS.theme]: 'sepia' });
  assert.equal(getStoredTheme(corruptStorage), null);
  assert.equal(resolveInitialTheme(corruptStorage, true), 'dark');

  // Saved explicit user choice overrides system preference and preserves financial keys
  const userStorage = createMemoryStorage({
    [STORAGE_KEYS.transactions]: JSON.stringify([]),
  });
  saveTheme('dark', userStorage);
  assert.equal(userStorage.getItem(STORAGE_KEYS.theme), 'dark');
  assert.equal(resolveInitialTheme(userStorage, false), 'dark');

  saveTheme('light', userStorage);
  assert.equal(resolveInitialTheme(userStorage, true), 'light');
  assert.equal(userStorage.getItem(STORAGE_KEYS.transactions), JSON.stringify([]));

  // Financial data reset does not erase saved theme preference
  clearAppStorage(userStorage);
  assert.equal(userStorage.getItem(STORAGE_KEYS.theme), 'light');
});
