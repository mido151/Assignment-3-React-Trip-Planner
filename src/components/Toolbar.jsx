import { useMemo, useState } from 'react'
import { useTrip } from '../context/TripProvider.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import { setServerErrors } from '../services/api.js'
import { TAGS, createStarterTrip, downloadRenderLog, filterCards } from '../utils/helpers.js'
import { validateDayTitle } from '../utils/validators.js'
import { createSeedTrip } from '../utils/seedData.js'

const buttonClass =
  'rounded border border-navy/30 bg-paper px-3 py-1.5 text-sm hover:border-navy disabled:opacity-50 dark:border-cream/30 dark:bg-navy-soft dark:hover:border-cream'

export default function Toolbar({ query, tag, onQueryChange, onTagChange }) {
  const { state, actions, isOnline, notify } = useTrip()
  const [newDayTitle, setNewDayTitle] = useState('')
  const [dayError, setDayError] = useState('')
  const [serverErrors, setServerErrorsState] = useState({ fail500: false, fail409: false })
  const [pendingConfirm, setPendingConfirm] = useState(null)

  const activeDays = useMemo(() => state.days.filter((day) => !day.archived), [state.days])
  const archivedDays = useMemo(() => state.days.filter((day) => day.archived), [state.days])
  const matchCount = useMemo(
    () =>
      filterCards(
        activeDays.flatMap((day) => day.cards),
        query,
        tag,
      ).length,
    [activeDays, query, tag],
  )
  const isFiltering = query !== '' || tag !== ''

  function handleAddDay(event) {
    event.preventDefault()
    const title = newDayTitle.trim() || `Day ${activeDays.length}`
    const message = validateDayTitle(title)
    setDayError(message)
    if (message) return
    actions.addDay(title)
    setNewDayTitle('')
  }

  async function toggleServerError(name) {
    const next = { ...serverErrors, [name]: !serverErrors[name] }
    setServerErrorsState(next)
    try {
      await setServerErrors(next)
    } catch {
      notify('Mock server is not running.', 'error')
    }
  }

  return (
    <section
      aria-label="Trip tools"
      className="flex flex-col gap-4 border-b border-navy/15 px-4 py-4 sm:px-6 dark:border-cream/15"
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-60 flex-1 flex-col">
          <label htmlFor="search" className="text-sm font-semibold">
            Search activities
          </label>
          <input
            id="search"
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="e.g. museum"
            className="mt-1 rounded border border-navy/40 bg-paper px-3 py-2 dark:border-cream/40 dark:bg-navy-soft"
          />
        </div>

        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-1 text-sm font-semibold">Filter by tag</legend>
          {['', ...TAGS].map((name) => (
            <button
              key={name || 'all'}
              type="button"
              aria-pressed={tag === name}
              onClick={() => onTagChange(name)}
              className={`rounded-full border-2 border-dashed px-3 py-1 text-sm font-semibold tracking-wide uppercase ${
                tag === name
                  ? 'border-stamp bg-stamp text-paper dark:border-stamp-light dark:bg-stamp-light dark:text-navy-deep'
                  : 'border-stamp text-stamp dark:border-stamp-light dark:text-stamp-light'
              }`}
            >
              {name || 'All'}
            </button>
          ))}
        </fieldset>
      </div>

      <p aria-live="polite" className="text-sm text-muted dark:text-muted-dark">
        {isFiltering
          ? `${matchCount} ${matchCount === 1 ? 'activity matches' : 'activities match'} your filters.`
          : `Showing all ${matchCount} activities.`}
      </p>

      <div className="flex flex-wrap items-end gap-3">
        <form onSubmit={handleAddDay} className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col">
            <label htmlFor="new-day" className="text-sm font-semibold">
              New day column
            </label>
            <input
              id="new-day"
              value={newDayTitle}
              onChange={(event) => setNewDayTitle(event.target.value)}
              placeholder={`Day ${activeDays.length}: …`}
              aria-invalid={dayError ? 'true' : 'false'}
              aria-describedby={dayError ? 'new-day-error' : undefined}
              className="mt-1 w-48 rounded border border-navy/40 bg-paper px-3 py-1.5 dark:border-cream/40 dark:bg-navy-soft"
            />
          </div>
          <button type="submit" className={buttonClass}>
            + Add day
          </button>
          {dayError && (
            <p id="new-day-error" className="w-full text-sm text-stamp dark:text-stamp-light">
              {dayError}
            </p>
          )}
        </form>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={actions.undo}
            disabled={state.past.length === 0}
            className={buttonClass}
            aria-keyshortcuts="Control+Z"
          >
            ↶ Undo
          </button>
          <button
            type="button"
            onClick={actions.redo}
            disabled={state.future.length === 0}
            className={buttonClass}
            aria-keyshortcuts="Control+Y"
          >
            ↷ Redo
          </button>
        </div>

        {archivedDays.length > 0 && (
          <label className="flex flex-col text-sm font-semibold">
            Restore archived day
            <select
              value=""
              onChange={(event) =>
                event.target.value && actions.setDayArchived(event.target.value, false)
              }
              className="mt-1 rounded border border-navy/40 bg-paper px-2 py-1.5 font-normal dark:border-cream/40 dark:bg-navy-soft"
            >
              <option value="">Choose a day…</option>
              {archivedDays.map((day) => (
                <option key={day.id} value={day.id}>
                  {day.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <details className="rounded border border-navy/20 bg-paper/60 px-3 py-2 text-sm dark:border-cream/20 dark:bg-navy-soft/60">
        <summary className="cursor-pointer font-semibold">
          Developer tools · {isOnline ? 'Online' : 'Offline'} · {state.pending.length} pending sync
        </summary>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={buttonClass}
            onClick={() =>
              setPendingConfirm({
                title: 'Seed 520 activities?',
                message:
                  'This replaces the current trip with 520 generated activities. You can undo it.',
                confirmLabel: 'Seed data',
                onConfirm: () => actions.replaceTrip(createSeedTrip(), 'Seeded 520 activities.'),
              })
            }
          >
            Seed 500+ activities
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() =>
              setPendingConfirm({
                title: 'Reset to sample trip?',
                message:
                  'This replaces the current trip with the small sample trip. You can undo it.',
                confirmLabel: 'Reset',
                onConfirm: () => actions.replaceTrip(createStarterTrip(), 'Sample trip restored.'),
              })
            }
          >
            Reset sample trip
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={actions.flushQueue}
            disabled={state.pending.length === 0}
          >
            Sync now
          </button>
          <button type="button" className={buttonClass} onClick={downloadRenderLog}>
            Download profiler data
          </button>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={serverErrors.fail500}
              onChange={() => toggleServerError('fail500')}
            />
            Simulate HTTP 500
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={serverErrors.fail409}
              onChange={() => toggleServerError('fail409')}
            />
            Simulate HTTP 409 conflict
          </label>
        </div>
        <p className="mt-2 text-muted dark:text-muted-dark">
          Shortcuts: Ctrl/Cmd + Z undo, Ctrl/Cmd + Y redo, Ctrl/Cmd + N (or Alt + N) quick-add.
        </p>
      </details>

      {pendingConfirm && (
        <ConfirmDialog
          title={pendingConfirm.title}
          message={pendingConfirm.message}
          confirmLabel={pendingConfirm.confirmLabel}
          onConfirm={() => {
            pendingConfirm.onConfirm()
            setPendingConfirm(null)
          }}
          onCancel={() => setPendingConfirm(null)}
        />
      )}
    </section>
  )
}
