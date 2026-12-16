# MoneyWise: Pocket Money & Savings Tracker

MoneyWise is a mobile-first personal finance tracker for students, built in Indian Rupees (₹). You can log pocket money and daily expenses, see where your money goes by category, and track progress toward a savings goal with a target date.

Built for **IAIB 2026 (Ignite AI), Stage 3**.

**Live app:** (https://moneywise-tau.vercel.app)

## Privacy and How It Works

Everything runs in the browser. There is no login, no sign-up, no backend server, and no external API keys. All data is stored in `localStorage`, so entries stay after you refresh or restart the browser.

Keys used:

- `moneywise:v1:transactions`
- `moneywise:v1:goal`
- `moneywise:v1:theme`

All data in the app and in the demo profile is fictional sample data.

## Screenshots

**Desktop (dark theme)**

![Desktop dark theme]<img width="1366" height="644" alt="Screenshot (1139)" src="https://github.com/user-attachments/assets/f510d25c-6d34-430d-a310-1999a0bb6fa4" />



**Desktop (light theme)**

![Desktop light theme]<img width="1366" height="647" alt="Screenshot (1140)" src="https://github.com/user-attachments/assets/59182cde-6e74-4979-8503-153ea069b769" />





**Mobile view**

![Mobile view]<img width="924" height="1599" alt="WhatsApp Image 2026-12-16 at 9 07 47 PM" src="https://github.com/user-attachments/assets/ae36803a-df99-406d-8a72-02635fe64cb5" />



**What-If Simulator and Coach**

![Simulator and Coach]<img width="1366" height="647" alt="Screenshot (1142)" src="https://github.com/user-attachments/assets/16379ea5-d0a0-40c9-ae79-d95b5a118dc7" />



## Core Features (F1 to F6)

**F1: Add an Entry**
Log the date, type (Money In or Money Out), category, amount in ₹, and an optional note. Categories are Pocket Money, Food & Snacks, Travel, Books, Entertainment, and Other. The form checks required fields and blocks blank values, zero or negative amounts, and impossible dates.

**F2: Saved History**
All transactions are listed newest first and saved in browser `localStorage`.

**F3: Edit and Delete**
Any transaction can be edited or removed. Totals, charts, progress bars, and alerts recalculate right away.

**F4: Filter and Search**
Filter by category and date range, and search by keyword (case-insensitive). Filters and search work together, and one click clears them.

**F5: Goal and Dashboard**
Set or edit a savings goal with a target amount in ₹ and a target date. The dashboard shows total money received, total spent, current balance, an interactive spending-by-category chart, and a goal progress bar.

**F6: Smart Alerts**
Alerts update as the data changes. They include:

- A date-aware daily savings target (how much ₹/day you need to save to hit the goal on time). It handles the reached, overdue, and negative-balance cases.
- The top spending category and its percentage share of total spending.

## Extra Features

- **Live Goal Impact Preview:** While you type a new expense, before saving it, the app shows how that spend changes the daily savings target.
- **What-If Savings Simulator:** A slider (works with mouse, touch, and keyboard) that shows how much ₹ you would save, and how many days earlier you would reach your goal, by cutting spending in your top category.
- **Monthly Spending Budget:** An optional monthly limit saved locally, with a progress bar and warnings at 80%, 100%, and over budget.
- **No-Spend Streak and Milestone Badges:** Tracks consecutive no-spend days and unlocks badges at 25%, 50%, 75%, and 100% of the savings goal.
- **Rule-Based MoneyWise Coach:** An offline, client-side insights engine that looks at your local transactions (spending trends, pacing, top spending drains). No API keys needed.
- **Demo Data and Safe Reset:** One click loads a fictional demo profile, and another resets everything. Both ask for confirmation first.
- **UI polish:** Light and dark theme toggle (saved in `localStorage`), a subtle hover-lift on cards with green highlights, and a small neon cursor follower on desktop that is disabled on mobile screens.

## Challenges and Fixes

A few real problems came up during testing:

1. **No-Spend Streak bug:** The streak showed an inflated 3,650-day count instead of resetting to 0 when an expense was logged today. This was a date-calculation bug and it is fixed.
2. **Small UI and validation issues:** Fixed chart pluralization ("1 categories" is now "1 category"), the goal wording when the balance is negative, and stricter date-picker validation on mobile.
3. **Dependencies and build:** Removed unused template packages and resolved a Vite 8 / `esbuild` peer dependency conflict (`ERESOLVE`), so the production build works cleanly on Vercel.

## Tools, Libraries and AI Used

**Libraries and stack**

- React 19
- TypeScript
- Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Lucide React (icons)
- Motion (animations)
- `@fontsource/manrope` (typography)
- `tsx` (unit tests)

**Hosting and deployment**

- GitHub
- Vercel

**AI tools used**

- **Google AI Studio (Hydrogen 4):** main application development
- **ChatGPT:** prompting, planning, and problem solving
- **Gemini:** debugging and auditing

## Running Locally

Install dependencies:

```bash
npm install
```

Start the dev server (runs at `http://localhost:3000`):

```bash
npm run dev
```

## Verification

Type check (TypeScript):

```bash
npm run lint
```

Unit tests for calculations, date validation, and persistence:

```bash
npx --yes tsx --test src/utils/finance.test.ts
```

Production build:

```bash
npm run build
```
