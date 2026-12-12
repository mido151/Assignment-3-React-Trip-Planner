import { useEffect, useRef } from 'react'
import { findCard, focusFirst, formatDuration, formatMoney, trapFocus } from '../utils/helpers.js'

export default function ConflictModal({
  conflict,
  days,
  currency,
  onKeepMine,
  onUseServer,
  onClose,
}) {
  const dialogRef = useRef(null)
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previousFocus = document.activeElement
    focusFirst(dialogRef.current)
    const handleKeyDown = (event) => trapFocus(event, dialogRef.current, () => closeRef.current())
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [])

  const found = findCard(days, conflict.change.entity.id)
  const local = found ? { ...found.card, dayId: found.day.id } : conflict.change.entity
  const server = conflict.server
  const dayName = (dayId) => days.find((day) => day.id === dayId)?.title ?? 'Unknown day'

  const rows = [
    { label: 'Title', mine: local.title, theirs: server.title },
    {
      label: 'Cost',
      mine: formatMoney(local.cost, currency),
      theirs: formatMoney(server.cost, currency),
    },
    {
      label: 'Duration',
      mine: formatDuration(local.duration),
      theirs: formatDuration(server.duration),
    },
    { label: 'Day', mine: dayName(local.dayId), theirs: dayName(server.dayId) },
    { label: 'Notes', mine: local.notes, theirs: server.notes },
    { label: 'Tags', mine: local.tags.join(', '), theirs: server.tags.join(', ') },
    { label: 'Version', mine: `v${local.version}`, theirs: `v${server.version}` },
  ]

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-navy-deep/70 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="conflict-title"
        aria-describedby="conflict-help"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border-t-4 border-stamp bg-paper p-5 text-ink shadow-xl dark:bg-navy-soft dark:text-cream"
      >
        <h2 id="conflict-title" className="font-display text-2xl">
          Version conflict
        </h2>
        <p id="conflict-help" className="mt-1 text-sm">
          This activity was changed somewhere else. Rows marked “Different” do not match. Choose
          which version to keep.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Your version compared with the server version</caption>
            <thead>
              <tr className="border-b-2 border-navy/30 dark:border-cream/30">
                <th scope="col" className="py-2 pr-3">
                  Field
                </th>
                <th scope="col" className="py-2 pr-3">
                  My version
                </th>
                <th scope="col" className="py-2 pr-3">
                  Server version
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isDifferent = row.mine !== row.theirs
                return (
                  <tr
                    key={row.label}
                    className={`border-b border-navy/15 dark:border-cream/15 ${isDifferent ? 'bg-gold/25' : ''}`}
                  >
                    <th scope="row" className="py-2 pr-3 align-top font-semibold">
                      {row.label}
                      {isDifferent && (
                        <span className="ml-2 rounded bg-stamp px-1.5 text-xs text-paper">
                          Different
                        </span>
                      )}
                    </th>
                    <td className="py-2 pr-3 align-top">{row.mine || '—'}</td>
                    <td className="py-2 pr-3 align-top">{row.theirs || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-navy/40 px-4 py-2 text-sm dark:border-cream/40"
          >
            Decide later
          </button>
          <button
            type="button"
            onClick={onUseServer}
            className="rounded border-2 border-navy px-4 py-2 text-sm font-semibold dark:border-gold"
          >
            Use Server Version
          </button>
          <button
            type="button"
            onClick={onKeepMine}
            className="rounded bg-navy px-4 py-2 text-sm font-semibold text-cream dark:bg-gold dark:text-navy-deep"
          >
            Keep My Version
          </button>
        </div>
      </div>
    </div>
  )
}
