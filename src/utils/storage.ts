import type { MonthlyBudget, SavingsGoal, Transaction } from '../types/finance';
import { isValidCalendarDate } from './dates';
import { roundCurrency } from './format';
import { isValidCategory, isValidTransactionType } from './validation';

export const STORAGE_KEYS = {
  transactions: 'moneywise:v1:transactions',
  goal: 'moneywise:v1:goal',
  monthlyBudget: 'moneywise:v1:monthlyBudget',
  theme: 'moneywise:v1:theme',
} as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LoadedAppState {
  transactions: Transaction[];
  goal: SavingsGoal | null;
  monthlyBudget: MonthlyBudget | null;
  recovered: boolean;
  recoveryMessage?: string;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeTransaction(raw: unknown, fallbackIndex: number): Transaction | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.id !== 'string' || obj.id.trim().length === 0) return null;
  if (typeof obj.date !== 'string' || !isValidCalendarDate(obj.date)) return null;
  if (typeof obj.type !== 'string' || !isValidTransactionType(obj.type)) return null;
  if (typeof obj.category !== 'string' || !isValidCategory(obj.category)) return null;
  if (typeof obj.amount !== 'number' || !Number.isFinite(obj.amount) || obj.amount <= 0) {
    return null;
  }

  const amount = roundCurrency(obj.amount);
  if (amount <= 0) return null;

  const note =
    typeof obj.note === 'string' && obj.note.trim().length > 0
      ? obj.note.trim().slice(0, 140)
      : undefined;

  const createdAt =
    typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
      ? obj.createdAt
      : fallbackIndex;

  return {
    id: obj.id.trim(),
    date: obj.date.trim(),
    type: obj.type,
    category: obj.category,
    amount,
    note,
    createdAt,
  };
}

function sanitizeGoal(raw: unknown): SavingsGoal | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.targetAmount !== 'number' || !Number.isFinite(obj.targetAmount) || obj.targetAmount <= 0) {
    return null;
  }
  if (typeof obj.targetDate !== 'string' || !isValidCalendarDate(obj.targetDate)) {
    return null;
  }

  const targetAmount = roundCurrency(obj.targetAmount);
  if (targetAmount <= 0) return null;

  const label =
    typeof obj.label === 'string' && obj.label.trim().length > 0
      ? obj.label.trim().slice(0, 60)
      : undefined;

  return {
    targetAmount,
    targetDate: obj.targetDate.trim(),
    label,
  };
}

function sanitizeMonthlyBudget(raw: unknown): MonthlyBudget | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.limitAmount !== 'number' || !Number.isFinite(obj.limitAmount) || obj.limitAmount <= 0) {
    return null;
  }

  const limitAmount = roundCurrency(obj.limitAmount);
  if (limitAmount <= 0) return null;

  return { limitAmount };
}

/**
 * Loads and validates persisted state from localStorage.
 * Preserves Phase 1 keys without renaming/migrating and recovers safely from corrupted JSON.
 */
export function loadPersistedState(storage: StorageLike | null = getDefaultStorage()): LoadedAppState {
  if (!storage) {
    return { transactions: [], goal: null, monthlyBudget: null, recovered: false };
  }

  let transactions: Transaction[] = [];
  let goal: SavingsGoal | null = null;
  let monthlyBudget: MonthlyBudget | null = null;
  let recovered = false;

  // 1. Transactions (Phase 1 key)
  try {
    const rawTx = storage.getItem(STORAGE_KEYS.transactions);
    if (rawTx !== null) {
      const parsed: unknown = JSON.parse(rawTx);
      if (!Array.isArray(parsed)) {
        recovered = true;
        storage.setItem(STORAGE_KEYS.transactions, JSON.stringify([]));
      } else {
        const seenIds = new Set<string>();
        const validList: Transaction[] = [];
        let droppedAny = false;

        parsed.forEach((item, idx) => {
          const clean = sanitizeTransaction(item, idx + 1);
          if (!clean || seenIds.has(clean.id)) {
            droppedAny = true;
            return;
          }
          seenIds.add(clean.id);
          validList.push(clean);
        });

        transactions = validList;
        if (droppedAny) {
          recovered = true;
          storage.setItem(STORAGE_KEYS.transactions, JSON.stringify(validList));
        }
      }
    }
  } catch {
    recovered = true;
    transactions = [];
    try {
      storage.setItem(STORAGE_KEYS.transactions, JSON.stringify([]));
    } catch {
      // Ignore storage quota errors during recovery
    }
  }

  // 2. Savings Goal (Phase 1 key)
  try {
    const rawGoal = storage.getItem(STORAGE_KEYS.goal);
    if (rawGoal !== null) {
      const parsed: unknown = JSON.parse(rawGoal);
      if (parsed === null) {
        goal = null;
      } else {
        const cleanGoal = sanitizeGoal(parsed);
        if (!cleanGoal) {
          recovered = true;
          storage.removeItem(STORAGE_KEYS.goal);
        } else {
          goal = cleanGoal;
        }
      }
    }
  } catch {
    recovered = true;
    goal = null;
    try {
      storage.removeItem(STORAGE_KEYS.goal);
    } catch {
      // Ignore storage errors
    }
  }

  // 3. Monthly Spending Budget (Phase 2 namespaced key)
  try {
    const rawBudget = storage.getItem(STORAGE_KEYS.monthlyBudget);
    if (rawBudget !== null) {
      const parsed: unknown = JSON.parse(rawBudget);
      if (parsed === null) {
        monthlyBudget = null;
      } else {
        const cleanBudget = sanitizeMonthlyBudget(parsed);
        if (!cleanBudget) {
          recovered = true;
          storage.removeItem(STORAGE_KEYS.monthlyBudget);
        } else {
          monthlyBudget = cleanBudget;
        }
      }
    }
  } catch {
    recovered = true;
    monthlyBudget = null;
    try {
      storage.removeItem(STORAGE_KEYS.monthlyBudget);
    } catch {
      // Ignore storage errors
    }
  }

  return {
    transactions,
    goal,
    monthlyBudget,
    recovered,
    recoveryMessage: recovered
      ? 'Some unreadable saved data was cleared so MoneyWise could start cleanly.'
      : undefined,
  };
}

export function saveTransactions(
  transactions: Transaction[],
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
  } catch {
    // Ignore storage write errors
  }
}

export function saveGoal(
  goal: SavingsGoal | null,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    if (goal === null) {
      storage.removeItem(STORAGE_KEYS.goal);
    } else {
      storage.setItem(STORAGE_KEYS.goal, JSON.stringify(goal));
    }
  } catch {
    // Ignore storage write errors
  }
}

export function saveMonthlyBudget(
  budget: MonthlyBudget | null,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    if (budget === null) {
      storage.removeItem(STORAGE_KEYS.monthlyBudget);
    } else {
      storage.setItem(STORAGE_KEYS.monthlyBudget, JSON.stringify(budget));
    }
  } catch {
    // Ignore storage write errors
  }
}

export function clearAppStorage(storage: StorageLike | null = getDefaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEYS.transactions);
    storage.removeItem(STORAGE_KEYS.goal);
    storage.removeItem(STORAGE_KEYS.monthlyBudget);
  } catch {
    // Ignore storage errors
  }
}

export function generateRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}
