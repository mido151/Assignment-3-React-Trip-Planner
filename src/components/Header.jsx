import { useMemo, useState } from 'react'
import { useTrip } from '../context/TripProvider.jsx'
import InlineEditor from './InlineEditor.jsx'
import { CURRENCIES, formatMoney, getTripTotals } from '../utils/helpers.js'
import { validateBudget } from '../utils/validators.js'

function Emblem() {
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11 shrink-0" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <ellipse cx="24" cy="24" rx="9" ry="21" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M3 24h42M7 13h34M7 35h34" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

function BudgetField({ budget, onSave }) {
  const [draft, setDraft] = useState(String(budget))
  const [error, setError] = useState('')

  function commit() {
    const message = validateBudget(draft)
    setError(message)
    if (!message && Number(draft) !== budget) onSave(Number(draft))
  }

  return (
    <div className="flex flex-col">
      <label htmlFor="trip-budget" className="text-xs tracking-wide text-cream/80 uppercase">
        Trip budget (L.E.)
      </label>
      <input
        id="trip-budget"
        type="number"
        min="0"
        step="100"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && commit()}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? 'budget-error' : undefined}
        className="mt-1 w-32 rounded border border-cream/40 bg-navy-deep px-2 py-1 text-cream"
      />
      {error && (
        <p id="budget-error" className="mt-1 text-xs text-stamp-light">
          {error}
        </p>
      )}
    </div>
  )
}

export default function Header({ theme, onToggleTheme, currency, onCurrencyChange }) {
  const { state, actions } = useTrip()
  const { trip, days } = state

  const totals = useMemo(() => getTripTotals(days), [days])
  const budget = trip?.budget ?? 0
  const usedPercent = budget > 0 ? Math.min(100, Math.round((totals.spend / budget) * 100)) : 0
  const isOverBudget = totals.spend > budget

  return (
    <header className="bg-navy text-cream shadow-md">
      <div className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 basis-full items-center gap-3 text-gold sm:basis-auto sm:flex-1">
          <Emblem />
          <div className="min-w-0">
            <p className="text-xs tracking-[0.3em] text-cream/80 uppercase">Travel Passport</p>
            <h1 className="font-display text-2xl text-gold">
              {trip ? (
                <InlineEditor
                  value={trip.name}
                  label="trip name"
                  validate={(name) => (name.trim() ? '' : 'Trip name is required.')}
                  onSave={(name) => actions.updateTrip({ name })}
                />
              ) : (
                'Loading trip…'
              )}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col text-xs tracking-wide text-cream/80 uppercase">
            Currency
            <select
              value={currency}
              onChange={(event) => onCurrencyChange(event.target.value)}
              className="mt-1 rounded border border-cream/40 bg-navy-deep px-2 py-1 text-sm text-cream normal-case"
            >
              {Object.entries(CURRENCIES).map(([code, { label }]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={theme === 'dark'}
            className="rounded border border-gold px-3 py-1.5 text-sm text-gold hover:bg-gold hover:text-navy-deep"
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      </div>

      {trip && (
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3 border-t border-cream/15 px-4 py-3 sm:px-6">
          <BudgetField
            key={`${trip.id}-${budget}`}
            budget={budget}
            onSave={(value) => actions.updateTrip({ budget: value })}
          />
          <div className="min-w-56 flex-1">
            <p className="text-sm">
              Spent <strong>{formatMoney(totals.spend, currency)}</strong> of{' '}
              {formatMoney(budget, currency)}
            </p>
            <div
              className="mt-1 h-2.5 overflow-hidden rounded-full bg-navy-deep"
              role="progressbar"
              aria-label="Budget used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={usedPercent}
            >
              <div
                className={`h-full transition-all ${isOverBudget ? 'bg-stamp-light' : 'bg-gold'}`}
                style={{ width: `${usedPercent}%` }}
              />
            </div>
            <p aria-live="polite" className="mt-1 text-xs">
              {isOverBudget
                ? `Over budget by ${formatMoney(totals.spend - budget, currency)}`
                : `${formatMoney(budget - totals.spend, currency)} left`}
            </p>
          </div>
          <p className="text-sm">
            <strong className="font-display text-2xl text-gold">{totals.activityCount}</strong>{' '}
            scheduled activities
          </p>
        </div>
      )}
    </header>
  )
}
