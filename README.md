# MoneyWise — Pocket Money & Savings Tracker

A mobile-first pocket money, expense, and dated savings goal tracker built with React, TypeScript, and Tailwind CSS. All amounts are formatted in Indian Rupees (`₹`).

## Privacy & Local Storage

MoneyWise runs **100% client-side** in your browser. There are no accounts, backends, API keys, or network calls. Transactions and your savings goal are persisted locally under versioned `localStorage` keys (`moneywise:v1:transactions` and `moneywise:v1:goal`).

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Scripts & Verification

```bash
# Run unit tests for calculations, date validation, and persistence
npx --yes tsx --test src/utils/finance.test.ts

# Type-check & lint
npm run lint

# Build for production
npm run build
```
