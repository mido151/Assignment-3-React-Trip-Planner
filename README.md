# Smart Trip & Itinerary Planner

SW302 User Interface Development, Assignment 3 (React).
An offline-first, single-page trip planner. You plan days as columns and activities as cards. Budget and
time totals update live.

**Author:** Mido Sherif
**Repository:** https://github.com/mido151/Assignment-3-React-Trip-Planner

![App screenshot](docs/screenshots/app-light-1280.png)

## Tech stack

- Vite + React 19 (JavaScript) + Tailwind CSS 4 (`@tailwindcss/vite`)
- Mock Service Worker (MSW) as the fake sync server
- ESLint 9 (`eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y` strict) + Prettier
- No board, drag-and-drop or virtualization libraries: HTML5 Drag & Drop, custom windowing, `crypto.randomUUID()` for UUID v4 ids

## Setup

```bash
npm install
npm run dev        # start the dev server at http://localhost:5173
npm run lint       # ESLint, 0 errors
npm run build      # production build into dist/
npm run preview    # serve the production build
npm run format     # Prettier
```

`public/mockServiceWorker.js` is created by `npx msw init public`. It is already in the repo.

## Seeding the 500+ activity dataset

1. Run the app and open **Developer tools** under the toolbar.
2. Click **Seed 500+ activities** and confirm.
   This replaces the trip with 520 generated activities in 11 day columns (`src/utils/seedData.js`) and saves them to localStorage.
3. **Reset sample trip** brings back the small trip. Both actions can be undone with Ctrl/Cmd + Z.

The same panel has **Simulate HTTP 500**, **Simulate HTTP 409 conflict**, **Sync now**, the online/offline
state, the number of pending changes, and **Download profiler data**.

## Features

- Day columns: add, rename (InlineEditor), archive and restore.
- Activity cards: view (ActivityDetailModal), add, edit, delete. Fields: title, notes, duration, cost, tags.
- Live totals per day (time and cost) with an "Overpacked day" warning above 12 hours. The header shows spend vs. budget and the activity count.
- Display currency: L.E., USD or EUR. Light and dark theme.
- Search and tag filter synced with the URL, for example `?tag=Food&q=museum`.
- Drag and drop to reorder cards or move them between days. Keyboard users get ↑/↓ buttons and a "move to day" select.
- Shortcuts: Ctrl/Cmd + Z undo, Ctrl/Cmd + Y redo, Ctrl/Cmd + N quick-add. They are ignored while typing in a field.
  Chrome keeps Ctrl + N for "new window", so **Alt + N** also works.
- Multi-level undo/redo (up to 50 steps).
- Optimistic saves through MSW. A 500 error rolls the change back and shows a Toast. A 409 error opens ConflictModal. Offline changes wait in a queue.
- Loading skeleton, empty states, drop-zone highlight, ConfirmDialog for destructive actions, ErrorBoundary.

## Architecture & Engineering Trade-offs

**Component hierarchy.** `main.jsx` starts the MSW worker, then renders `App`. `App` keeps the UI
preferences (theme, currency) and the filters in `useState`, and wraps everything in `TripProvider`.
Inside it are `Header`, `Toolbar`, and `ItineraryBoard` (inside an `ErrorBoundary`). The board renders
one `DayColumn` per active day, and each column renders `ActivityCard`s. The board owns the modal state.
`ActivityDetailModal` and `ConflictModal` are loaded with `React.lazy` inside `Suspense`, so their code
downloads only when they first open.

**State.** All trip data (trip name and budget, days, cards, pending sync queue, undo/redo history) lives
in one `useReducer` inside `TripProvider` and is shared through Context. Components never change data
directly. They call action functions such as `moveActivity`, and these dispatch reducer actions. The
reducer copies data immutably. Before every undoable change it pushes the old `{ trip, days }` onto
`past`, which makes undo/redo a simple stack swap. An effect saves the state to localStorage after every
change, and on start another effect loads it back (hydration), so the app keeps working without a network.

**URL synchronization.** The filters are UI state, not trip data, so they live in `App`, not in the
reducer. One effect writes them to `URLSearchParams` with `history.replaceState`. A `popstate` listener
and the initial `useState(readFiltersFromUrl)` read them back. Refreshing or sharing the link keeps the
filtered view, and the stored trip never changes.

**Optimistic UI and rollback.** `saveOptimistically` first takes a snapshot of `{ trip, days }`, then
dispatches the action, so the card and its rolled-up totals change at once. Then it sends the change to
`/api/sync`, where MSW waits 700 ms. On success the server version number is saved. On HTTP 500 the
reducer gets `RESTORE` with the snapshot. Totals are derived with `useMemo`, so they roll back too, and a
Toast explains the problem. On HTTP 409 the server copy is shown in `ConflictModal` with the differing
fields marked, and the user picks "Keep My Version" or "Use Server Version". When the browser is offline,
the change goes into a `pending` queue. The queue is flushed by an `online` listener and by a 30-second
interval, and both are removed in the effect cleanup. By default the server uses Last-Write-Wins.

**Performance.** `ActivityCard` and `DayColumn` use `React.memo`. Callbacks come from `useCallback`, and
`dayOptions` is memoized by value, so editing one card re-renders only its own column. Columns with more
than 30 cards use custom windowing: only the visible rows plus 3 extra rows are rendered, with padding
standing in for the rest. With 520 cards, a single-card edit took 3.4 ms instead of 149.7 ms (see
`docs/performance-analysis.md`).

**Trade-off.** localStorage was chosen over IndexedDB because it is simpler and fast enough for about
500 cards. The app shell itself is not cached for offline use, because the MSW service worker already
owns the page scope.

**UI debugging challenge.** The first axe run on the 520-card board reported `landmark-unique`.
Nothing looked wrong on screen. The cause was the column top: it was a `<header>` inside a plain `<div>`,
and the browser treated each one as a page "banner" landmark, so screen readers heard 12 banners. I
changed it to a `<div>` and gave each scrollable virtual list its own `aria-label`. The audit is now clean.

## Docs

See [docs/README.md](docs/README.md): the axe audit, React Profiler export and analysis, the build output screenshot, and app screenshots.

## Project structure

```
src/
  components/  ItineraryBoard, DayColumn, ActivityCard, ActivityDetailModal, ConflictModal,
               Header, Toolbar, ConfirmDialog, InlineEditor, ErrorBoundary, Toast
  context/     TripProvider.jsx, tripReducer.js
  mocks/       handlers.js (MSW handlers), browser.js (worker setup)
  services/    api.js (fetch wrappers), storage.js (localStorage)
  utils/       validators.js, helpers.js, seedData.js
  App.jsx, main.jsx
docs/          audit, profiler, build output
```
