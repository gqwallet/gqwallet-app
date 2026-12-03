# GQWallet App

Personal finance web app for GQWallet: accounts, credit cards, income and expenses, fixed payments, budgets, savings goals, cash flow, reports, calendar sync and CSV exports, in PEN and USD without mixing currencies. It is the frontend of [`qs-gqwallet-api`](../qs-gqwallet-api) and implements the GQWallet requirements specification v0.9.2 (all FRs except the *Won't* ones) with the Figma mockups as visual reference.

## Stack

| Concern | Choice |
|---|---|
| UI | React 19.3 + TypeScript 6.0 |
| Build | Vite 8.3 |
| Routing | React Router 8.5 |
| Styling | Tailwind CSS 4.3 with the GQWallet design tokens (`src/styles/global.css`), mobile-first |
| HTTP | Axios 1.21 behind a single client (`src/services/api-client.ts`), session in an httpOnly cookie |
| Icons and font | Material Symbols Rounded, Inter |
| Unit tests | Vitest 5 + Testing Library |
| End-to-end tests | Playwright 1.65 (desktop and iPhone 16 Pro viewports) |
| Lint | ESLint 10 + typescript-eslint + TSDoc |

## Architecture

Layered React architecture (Quedena Studio `qs-react-frontend`):

```
src/
├── components/   ui/ (design-system primitives), layout/ (shell), <feature>/ (feature components)
├── pages/        one screen per file; data comes from hooks
├── hooks/        use cases: loading, writing and state of each screen
├── services/     typed access to the backend (one file per bounded context)
├── context/      session and toasts
├── navigation/   routes, guards and paths
├── types/        backend resources and transport types
└── utils/        pure formatting, parsing and labels
```

Pages never call services, components never read context or services, and services never import React. `python3 audit_frontend.py .` (from the `qs-react-frontend` skill) checks these rules.

## Budget copy and report drill-down (v1.15)

Requires `qs-gqwallet-api` with `POST /budget-copies` `currency` (C1), `ReportSlice.key` and the report trend fields (C2, C3), `GET /transactions?merchant=` (C4) and `GET /report-details/me` (C5). Everything is additive: without the new fields the report keeps its previous layout.

- **Copy limits** (`/presupuesto`): the source month resets to the month before the target each time the dialog opens, only the visible currency is previewed and copied, a "Nada por copiar" reason and retryable preview/copy errors are shown inside the dialog, and an empty month offers "Copiar desde <mes anterior>". Hooks: `useBudget` (`copyFrom`, `copyError`) and `useCopyPreview`.
- **Reports** (`/reportes`): adds "Variación vs. <periodo anterior>", "Gasto/Ingreso diario promedio" (each with a help panel) and a "Participación por categoría" donut. Rows of top categories, top merchants and income categories open a detail dialog (`useReportDetail`: totals and monthly trend from C5, paginated movements from `GET /transactions`) with "Ver en Movimientos".
- **Movimientos** (`/movimientos`): reads `from`, `to`, `currency`, `nature`, `categoryId` and `merchant` from the URL on load; a merchant filter shows as a removable chip. Without params it behaves as before.

Design: Figma section "17 · Propuesta v1.15" (frames 13.7 to 13.10 and 16.2 to 16.4, mobile and desktop).

## Split expense across categories (v1.16)

Requires `qs-gqwallet-api` with the split contract: `splits: [{categoryId, amount}]` on `POST`/`PUT /transactions` (C1), `splits` on `TransactionResource` and `splitCount` on `GET /ledger-entries` (C2), and `categoryAmount` when `categoryId` filters `/transactions` and `/ledger-entries` (C3). Everything is additive: without those fields every screen behaves as before.

- **Form** (`/movimientos/nuevo`, `/movimientos/:id`): expenses offer "Dividir en varias categorías" under Categoría. The split editor (`SplitEditor`, arithmetic in `utils/splits.ts`) takes 2 to 5 parts with a category and an amount each, an `S/ | %` switch (percentages convert to soles with the cent remainder on the last part), a last part that completes the remainder until edited, and a live balance. Saving is blocked until the parts add up to the amount and categories are distinct. "Usar una sola categoría" keeps the first category and sends no `splits`; switching to Ingreso clears the split.
- **Lists**: Movimientos and the current-cycle expenses of a card show `<principal> + N` and a "Dividido" badge. With a category filter (also from the report drill-down) rows show that category's portion (`categoryAmount`) and "Parte de S/ <total>".
- **Toasts and titles** name the principal category plus ` + N`.

Design: Figma section "18 · Propuesta v1.16 · Gasto dividido en categorías" (frames 07.8 to 07.11, 08.3, 06.4 and 16.5, mobile and desktop). E2E: `e2e/split-expense.spec.ts` needs the API branch with the split contract.

## Getting started

```bash
cp .env.example .env          # VITE_API_BASE_URL=http://localhost:8080
npm install
npm run dev                   # http://localhost:5173
```

The backend must allow `http://localhost:5173` in `CORS_ALLOWED_ORIGIN`. Google Calendar sync needs `VITE_GOOGLE_CLIENT_ID` and the matching client configured in the backend.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type-check and production build |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end tests against the running backend (Postgres + `qs-gqwallet-api`) using the installed Google Chrome |
