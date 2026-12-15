export const CATEGORIES = [
  'Pocket Money',
  'Food & Snacks',
  'Travel',
  'Books',
  'Entertainment',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type TransactionType = 'in' | 'out';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD in local calendar date
  type: TransactionType;
  category: Category;
  amount: number;
  note?: string;
  createdAt: number; // epoch ms used as deterministic tie-breaker for equal dates
}

export interface SavingsGoal {
  targetAmount: number;
  targetDate: string; // YYYY-MM-DD in local calendar date
  label?: string;
}

export interface MonthlyBudget {
  limitAmount: number;
}

export interface FilterState {
  category: 'All' | Category;
  startDate: string;
  endDate: string;
  query: string;
}
