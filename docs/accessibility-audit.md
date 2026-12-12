# Accessibility audit (axe-core 4.10.2)

Rules run: WCAG 2.0 A/AA, WCAG 2.1 A/AA and axe best practices.
The audit ran with Playwright against the running app (`npm run dev`).

![axe report](axe-report.png)

| Screen | Rules passed | Critical | Serious | Moderate / minor |
|---|---|---|---|---|
| Board, light theme | 45 | 0 | 0 | 0 |
| Board, dark theme | 45 | 0 | 0 | 0 |
| Edit activity modal open | 46 | 0 | 0 | 0 |
| Board with 520 seeded activities (virtualized columns) | 45 | 0 | 0 | 0 |

Result: **0 critical and 0 serious issues** on every screen.

## Problem found and fixed during the audit

The first run reported `landmark-unique` on the seeded board. Each day column used a `<header>`
element inside a plain `<div>`, so every column became an extra "banner" landmark. The column top
was changed to a `<div>`, and the scrollable virtual list got a unique `aria-label`. The next run was clean.

## Manual keyboard checks (also automated in Playwright)

- Tab reaches every control: search, tag filters, add day, undo/redo, card buttons, move selects.
- Move cards without a mouse: ↑ / ↓ buttons and the "Move to another day" select on each card.
- Modals (ActivityDetailModal, ConflictModal, ConfirmDialog): focus moves inside, Tab and Shift+Tab
  stay inside, Esc closes, focus returns to the button that opened it.
- `aria-live` regions announce: filter result count, budget left / over budget, overpacked day,
  and every add / move / delete / undo.
