import { useEffect, useRef, useState } from 'react'
import { TAGS, focusFirst, formatDuration, formatMoney, trapFocus } from '../utils/helpers.js'
import { validateActivity } from '../utils/validators.js'

const fieldClass =
  'mt-1 w-full rounded border border-navy/40 bg-paper px-3 py-2 text-ink dark:border-cream/40 dark:bg-navy-deep dark:text-cream'

function toForm(activity) {
  return {
    title: activity?.title ?? '',
    notes: activity?.notes ?? '',
    duration: String(activity?.duration ?? 60),
    cost: String(activity?.cost ?? 0),
    tags: activity?.tags ?? [],
  }
}

export default function ActivityDetailModal({
  startMode,
  activity,
  dayTitle,
  currency,
  onSave,
  onClose,
}) {
  const [mode, setMode] = useState(startMode)
  const [form, setForm] = useState(() => toForm(activity))
  const [errors, setErrors] = useState({})
  const dialogRef = useRef(null)
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previousFocus = document.activeElement
    const handleKeyDown = (event) => trapFocus(event, dialogRef.current, () => closeRef.current())
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [])

  useEffect(() => {
    focusFirst(dialogRef.current)
  }, [mode])

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  function toggleTag(tag) {
    setForm((current) => ({
      ...current,
      tags: current.tags.includes(tag)
        ? current.tags.filter((item) => item !== tag)
        : [...current.tags, tag],
    }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const fields = {
      title: form.title.trim(),
      notes: form.notes.trim(),
      duration: Number(form.duration),
      cost: Math.round(Number(form.cost) * 100) / 100,
      tags: form.tags,
    }
    const foundErrors = validateActivity(fields)
    setErrors(foundErrors)
    if (Object.keys(foundErrors).length === 0) onSave(fields)
  }

  const heading =
    mode === 'add' ? 'New activity' : mode === 'edit' ? 'Edit activity' : activity.title

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-navy-deep/70 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-modal-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border-t-4 border-navy bg-paper p-5 text-ink shadow-xl dark:border-gold dark:bg-navy-soft dark:text-cream"
      >
        <p className="text-xs tracking-[0.2em] text-muted uppercase dark:text-muted-dark">
          {dayTitle}
        </p>
        <h2 id="activity-modal-title" className="font-display text-2xl">
          {heading}
        </h2>

        {mode === 'view' ? (
          <>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="font-semibold">Notes</dt>
              <dd>{activity.notes || 'No notes.'}</dd>
              <dt className="font-semibold">Duration</dt>
              <dd>
                {formatDuration(activity.duration)} ({activity.duration} minutes)
              </dd>
              <dt className="font-semibold">Estimated cost</dt>
              <dd>{formatMoney(activity.cost, currency)}</dd>
              <dt className="font-semibold">Tags</dt>
              <dd>{activity.tags.length ? activity.tags.join(', ') : 'None'}</dd>
              <dt className="font-semibold">Version</dt>
              <dd>
                v{activity.version} · last changed{' '}
                {new Date(activity.lastModifiedAt).toLocaleString()}
              </dd>
            </dl>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-navy/40 px-4 py-2 text-sm dark:border-cream/40"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className="rounded bg-navy px-4 py-2 text-sm font-semibold text-cream dark:bg-gold dark:text-navy-deep"
              >
                Edit
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-4">
            <div>
              <label htmlFor="activity-title" className="text-sm font-semibold">
                Title
              </label>
              <input
                id="activity-title"
                value={form.title}
                onChange={(event) => updateField('title', event.target.value)}
                aria-invalid={errors.title ? 'true' : 'false'}
                aria-describedby={errors.title ? 'title-error' : undefined}
                className={fieldClass}
              />
              {errors.title && (
                <p id="title-error" className="mt-1 text-sm text-stamp dark:text-stamp-light">
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="activity-notes" className="text-sm font-semibold">
                Notes / description
              </label>
              <textarea
                id="activity-notes"
                rows="3"
                value={form.notes}
                onChange={(event) => updateField('notes', event.target.value)}
                className={fieldClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="activity-duration" className="text-sm font-semibold">
                  Duration (minutes)
                </label>
                <input
                  id="activity-duration"
                  type="number"
                  min="1"
                  max="1440"
                  value={form.duration}
                  onChange={(event) => updateField('duration', event.target.value)}
                  aria-invalid={errors.duration ? 'true' : 'false'}
                  aria-describedby={errors.duration ? 'duration-error' : undefined}
                  className={fieldClass}
                />
                {errors.duration && (
                  <p id="duration-error" className="mt-1 text-sm text-stamp dark:text-stamp-light">
                    {errors.duration}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="activity-cost" className="text-sm font-semibold">
                  Estimated cost (L.E.)
                </label>
                <input
                  id="activity-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.cost}
                  onChange={(event) => updateField('cost', event.target.value)}
                  aria-invalid={errors.cost ? 'true' : 'false'}
                  aria-describedby={errors.cost ? 'cost-error' : undefined}
                  className={fieldClass}
                />
                {errors.cost && (
                  <p id="cost-error" className="mt-1 text-sm text-stamp dark:text-stamp-light">
                    {errors.cost}
                  </p>
                )}
              </div>
            </div>

            <fieldset>
              <legend className="text-sm font-semibold">Category tags</legend>
              <div className="mt-2 flex flex-wrap gap-3">
                {TAGS.map((tag) => (
                  <label key={tag} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.tags.includes(tag)}
                      onChange={() => toggleTag(tag)}
                    />
                    {tag}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-navy/40 px-4 py-2 text-sm dark:border-cream/40"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-navy px-4 py-2 text-sm font-semibold text-cream dark:bg-gold dark:text-navy-deep"
              >
                {mode === 'add' ? 'Add activity' : 'Save changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
