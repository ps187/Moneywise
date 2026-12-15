import type { MonthlyBudget, SavingsGoal, Transaction } from '../types/finance';
import { addDaysToLocalDate, getTodayLocalDateString, isWeekendLocalDate } from './dates';

export interface DemoDataset {
  goal: SavingsGoal;
  monthlyBudget: MonthlyBudget;
  transactions: Transaction[];
}

/**
 * Generates Kabir's coherent student demo profile relative to the user's current local calendar date.
 * Ensures realistic weekday/weekend spending across the current period, a 2-day no-spend streak,
 * an 86% monthly budget warning, and unlocked 25% + 50% milestone badges.
 */
export function createDemoDataset(todayStr: string = getTodayLocalDateString()): DemoDataset {
  const baseTime = Date.now();
  const targetDate = addDaysToLocalDate(todayStr, 12);

  // Pick 2 distinct weekend days and 4 distinct weekdays in the recent 2..13 day window
  // so no-spend streak stays at 2 days (today & yesterday have no Money Out) and Coach
  // always has >= 2 weekend and >= 2 weekday spending days regardless of the current day of week.
  const recentWeekends: string[] = [];
  const recentWeekdays: string[] = [];

  for (let offset = 2; offset <= 13; offset += 1) {
    const candidate = addDaysToLocalDate(todayStr, -offset);
    if (isWeekendLocalDate(candidate)) {
      if (recentWeekends.length < 2) recentWeekends.push(candidate);
    } else if (recentWeekdays.length < 4) {
      recentWeekdays.push(candidate);
    }
  }

  const weekend1 = recentWeekends[0] ?? addDaysToLocalDate(todayStr, -6);
  const weekend2 = recentWeekends[1] ?? addDaysToLocalDate(todayStr, -7);
  const weekday1 = recentWeekdays[0] ?? addDaysToLocalDate(todayStr, -2);
  const weekday2 = recentWeekdays[1] ?? addDaysToLocalDate(todayStr, -4);
  const weekday3 = recentWeekdays[2] ?? addDaysToLocalDate(todayStr, -8);
  const weekday4 = recentWeekdays[3] ?? addDaysToLocalDate(todayStr, -10);

  const transactions: Transaction[] = [
    {
      id: 'demo-kabir-1',
      date: addDaysToLocalDate(todayStr, -11),
      type: 'in',
      category: 'Pocket Money',
      amount: 1800,
      note: 'Monthly pocket allowance from parents',
      createdAt: baseTime - 9000,
    },
    {
      id: 'demo-kabir-2',
      date: weekday4,
      type: 'out',
      category: 'Books',
      amount: 340,
      note: 'Physics lab manual and graph notebook',
      createdAt: baseTime - 8000,
    },
    {
      id: 'demo-kabir-3',
      date: weekday3,
      type: 'out',
      category: 'Travel',
      amount: 180,
      note: 'Metro card recharge for college commute',
      createdAt: baseTime - 7000,
    },
    {
      id: 'demo-kabir-4',
      date: weekend2,
      type: 'out',
      category: 'Food & Snacks',
      amount: 260,
      note: 'Canteen masala dosa and cold coffee',
      createdAt: baseTime - 6000,
    },
    {
      id: 'demo-kabir-5',
      date: addDaysToLocalDate(todayStr, -5),
      type: 'in',
      category: 'Other',
      amount: 600,
      note: 'Birthday gift from aunt',
      createdAt: baseTime - 5000,
    },
    {
      id: 'demo-kabir-6',
      date: weekend1,
      type: 'out',
      category: 'Entertainment',
      amount: 240,
      note: 'Weekend matinee movie ticket & popcorn',
      createdAt: baseTime - 4000,
    },
    {
      id: 'demo-kabir-7',
      date: weekday2,
      type: 'out',
      category: 'Food & Snacks',
      amount: 190,
      note: 'Samosa & chai after study group',
      createdAt: baseTime - 3000,
    },
    {
      id: 'demo-kabir-8',
      date: todayStr,
      type: 'in',
      category: 'Pocket Money',
      amount: 300,
      note: 'Weekend tutoring help',
      createdAt: baseTime - 2000,
    },
    {
      id: 'demo-kabir-9',
      date: weekday1,
      type: 'out',
      category: 'Other',
      amount: 80,
      note: 'Printouts and spiral binding',
      createdAt: baseTime - 1000,
    },
  ];

  // Net balance = (1800 + 600 + 300) - (340 + 180 + 260 + 240 + 190 + 80) = 2700 - 1290 = ₹1,410
  // Goal progress = 1410 / 2000 = 70.5% (unlocks 25% & 50% badges; ₹590 left across 12 days => ₹50/day).
  // Monthly budget = ₹1,500 => ₹1,290 spent (86% -> triggers 80% warning).
  // Largest spending category = Food & Snacks (₹450 / ₹1,290 = 34.9%).
  // No-spend streak = 2 days (today & yesterday have no Money Out; Money In today does not break streak).
  const goal: SavingsGoal = {
    targetAmount: 2000,
    targetDate,
    label: 'Wireless Headphones',
  };

  const monthlyBudget: MonthlyBudget = {
    limitAmount: 1500,
  };

  return { goal, monthlyBudget, transactions };
}
