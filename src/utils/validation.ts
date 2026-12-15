import { CATEGORIES, type Category, type TransactionType } from '../types/finance';
import { isValidCalendarDate } from './dates';
import { roundCurrency } from './format';

export interface TransactionFormInput {
  date: string;
  dateBadInput?: boolean;
  type: string;
  category: string;
  amount: string;
  note?: string;
}

export interface TransactionFormErrors {
  date?: string;
  type?: string;
  category?: string;
  amount?: string;
  note?: string;
}

export interface GoalFormInput {
  targetAmount: string;
  targetDate: string;
  targetDateBadInput?: boolean;
  label?: string;
}

export interface GoalFormErrors {
  targetAmount?: string;
  targetDate?: string;
  label?: string;
}

export function isValidCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

export function isValidTransactionType(value: string): value is TransactionType {
  return value === 'in' || value === 'out';
}

export function parsePositiveAmount(raw: string): number | null {
  const cleaned = raw.trim().replaceAll(',', '');
  if (!cleaned) return null;
  // Reject non-numeric strings like "12abc" or "Infinity"
  if (!/^[+-]?\d+(\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  const rounded = roundCurrency(num);
  return rounded > 0 ? rounded : null;
}

export function validateTransactionInput(input: TransactionFormInput): {
  errors: TransactionFormErrors;
  validData?: {
    date: string;
    type: TransactionType;
    category: Category;
    amount: number;
    note?: string;
  };
} {
  const errors: TransactionFormErrors = {};

  if (input.dateBadInput) {
    errors.date = 'Enter a real calendar date.';
  } else if (!input.date.trim()) {
    errors.date = 'Date is required.';
  } else if (!isValidCalendarDate(input.date)) {
    errors.date = 'Please enter a valid calendar date (YYYY-MM-DD).';
  }

  if (!isValidTransactionType(input.type)) {
    errors.type = 'Choose Money In or Money Out.';
  }

  if (!isValidCategory(input.category)) {
    errors.category = 'Select a valid category.';
  }

  const parsedAmount = parsePositiveAmount(input.amount);
  if (!input.amount.trim()) {
    errors.amount = 'Amount is required.';
  } else if (parsedAmount === null) {
    errors.amount = 'Enter a valid amount greater than ₹0.';
  }

  const trimmedNote = (input.note ?? '').trim();
  if (trimmedNote.length > 140) {
    errors.note = 'Note must be 140 characters or fewer.';
  }

  if (Object.keys(errors).length > 0 || parsedAmount === null) {
    return { errors };
  }

  return {
    errors: {},
    validData: {
      date: input.date.trim(),
      type: input.type as TransactionType,
      category: input.category as Category,
      amount: parsedAmount,
      note: trimmedNote || undefined,
    },
  };
}

export function validateGoalInput(input: GoalFormInput): {
  errors: GoalFormErrors;
  validData?: {
    targetAmount: number;
    targetDate: string;
    label?: string;
  };
} {
  const errors: GoalFormErrors = {};

  const parsedTarget = parsePositiveAmount(input.targetAmount);
  if (!input.targetAmount.trim()) {
    errors.targetAmount = 'Target amount is required.';
  } else if (parsedTarget === null) {
    errors.targetAmount = 'Enter a valid target amount greater than ₹0.';
  }

  if (input.targetDateBadInput) {
    errors.targetDate = 'Enter a real calendar date.';
  } else if (!input.targetDate.trim()) {
    errors.targetDate = 'Target date is required.';
  } else if (!isValidCalendarDate(input.targetDate)) {
    errors.targetDate = 'Please enter a valid calendar date.';
  }

  const trimmedLabel = (input.label ?? '').trim();
  if (trimmedLabel.length > 60) {
    errors.label = 'Goal name must be 60 characters or fewer.';
  }

  if (Object.keys(errors).length > 0 || parsedTarget === null) {
    return { errors };
  }

  return {
    errors: {},
    validData: {
      targetAmount: parsedTarget,
      targetDate: input.targetDate.trim(),
      label: trimmedLabel || undefined,
    },
  };
}

export function validateFilterDateRange(
  startDate: string,
  endDate: string,
  startBadInput?: boolean,
  endBadInput?: boolean,
): string | null {
  if (startBadInput || (startDate && !isValidCalendarDate(startDate))) {
    return 'Start date is not a valid calendar date.';
  }
  if (endBadInput || (endDate && !isValidCalendarDate(endDate))) {
    return 'End date is not a valid calendar date.';
  }
  if (startDate && endDate && startDate > endDate) {
    return 'Start date cannot be after end date.';
  }
  return null;
}

export interface BudgetFormErrors {
  limitAmount?: string;
}

export function validateMonthlyBudgetInput(rawLimit: string): {
  errors: BudgetFormErrors;
  validData?: { limitAmount: number };
} {
  const errors: BudgetFormErrors = {};
  const parsed = parsePositiveAmount(rawLimit);

  if (!rawLimit.trim()) {
    errors.limitAmount = 'Monthly budget limit is required.';
  } else if (parsed === null) {
    errors.limitAmount = 'Enter a valid monthly budget greater than ₹0.';
  }

  if (Object.keys(errors).length > 0 || parsed === null) {
    return { errors };
  }

  return {
    errors: {},
    validData: { limitAmount: parsed },
  };
}

