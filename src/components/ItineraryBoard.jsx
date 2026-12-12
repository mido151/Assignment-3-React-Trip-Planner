import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { useTrip } from '../context/TripProvider.jsx'
import DayColumn from './DayColumn.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import { findCard, isTypingTarget } from '../utils/helpers.js'

const ActivityDetailModal = lazy(() => import('./ActivityDetailModal.jsx'))
const ConflictModal = lazy(() => import('./ConflictModal.jsx'))

function ModalFallback() {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-navy-deep/70 p-4">
      <p role="status" className="rounded bg-paper px-5 py-3 text-ink shadow-lg">
        Loading window…
      </p>
    </div>
  )
}

function BoardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading your trip"
      className="flex flex-col gap-4 py-6 md:flex-row"
    >
      {[1, 2, 3].map((number) => (
        <div
          key={number}
          className="h-96 w-full shrink-0 animate-pulse rounded-lg bg-navy/10 md:w-80 dark:bg-cream/10"
        >
          <div className="m-4 h-6 w-2/3 rounded bg-navy/15 dark:bg-cream/15" />
          <div className="m-4 h-24 rounded bg-navy/15 dark:bg-cream/15" />
          <div className="m-4 h-24 rounded bg-navy/15 dark:bg-cream/15" />
        </div>
      ))}
    </div>
  )
}

export default function ItineraryBoard({ query, tag, currency }) {
  const { state, actions, conflict, resolveConflict } = useTrip()
  const [detail, setDetail] = useState(null)
  const [pendingConfirm, setPendingConfirm] = useState(null)

  const visibleDays = useMemo(() => state.days.filter((day) => !day.archived), [state.days])
  const dayOptionsJson = JSON.stringify(visibleDays.map(({ id, title }) => ({ id, title })))
  const dayOptions = useMemo(() => JSON.parse(dayOptionsJson), [dayOptionsJson])

  const openQuickAdd = useCallback(() => {
    if (dayOptions.length > 0) setDetail({ mode: 'add', dayId: dayOptions[0].id })
  }, [dayOptions])

  useEffect(() => {
    function handleKeyDown(event) {
      const key = event.key.toLowerCase()
      const usesModifier = event.ctrlKey || event.metaKey
      const isQuickAdd = (usesModifier || event.altKey) && key === 'n'
      if (!usesModifier && !isQuickAdd) return
      if (isTypingTarget(document.activeElement)) return

      if (key === 'z' && !event.shiftKey) {
        event.preventDefault()
        actions.undo()
      } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
        event.preventDefault()
        actions.redo()
      } else if (isQuickAdd) {
        event.preventDefault()
        openQuickAdd()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [actions, openQuickAdd])

  const handleOpen = useCallback((cardId) => setDetail({ mode: 'view', cardId }), [])
  const handleEdit = useCallback((cardId) => setDetail({ mode: 'edit', cardId }), [])
  const handleAdd = useCallback((dayId) => setDetail({ mode: 'add', dayId }), [])

  const handleDelete = useCallback(
    (cardId, title) => {
      setPendingConfirm({
        title: 'Delete activity?',
        message: `"${title}" will be removed from your trip.`,
        confirmLabel: 'Delete',
        onConfirm: () => actions.deleteActivity(cardId),
      })
    },
    [actions],
  )

  const handleArchive = useCallback(
    (dayId, title) => {
      setPendingConfirm({
        title: 'Archive day?',
        message: `"${title}" and its activities will be hidden. You can restore it from the toolbar.`,
        confirmLabel: 'Archive',
        onConfirm: () => actions.setDayArchived(dayId, true),
      })
    },
    [actions],
  )

  const closeDetail = useCallback(() => setDetail(null), [])
  const closeConfirm = useCallback(() => setPendingConfirm(null), [])
  const closeConflict = useCallback(() => resolveConflict('later'), [resolveConflict])

  if (state.status === 'loading') return <BoardSkeleton />

  const detailCard = detail?.cardId ? findCard(state.days, detail.cardId) : null
  const detailDayId = detailCard ? detailCard.day.id : detail?.dayId
  const detailDayTitle = state.days.find((day) => day.id === detailDayId)?.title ?? ''

  return (
    <>
      <h2 className="sr-only">Itinerary board</h2>
      {visibleDays.length === 0 ? (
        <p className="my-10 rounded-lg border-2 border-dashed border-navy/30 p-8 text-center dark:border-cream/30">
          No day columns yet. Add your first day from the toolbar above.
        </p>
      ) : (
        <div className="flex flex-col gap-4 py-6 md:flex-row md:items-start md:overflow-x-auto">
          {visibleDays.map((day) => (
            <DayColumn
              key={day.id}
              day={day}
              query={query}
              tag={tag}
              currency={currency}
              dayOptions={dayOptions}
              onOpen={handleOpen}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onAdd={handleAdd}
              onArchive={handleArchive}
              onRename={actions.renameDay}
              onMove={actions.moveActivity}
              onStep={actions.moveActivityByStep}
            />
          ))}
        </div>
      )}

      {detail && (detail.mode === 'add' || detailCard) && (
        <Suspense fallback={<ModalFallback />}>
          <ActivityDetailModal
            key={detail.cardId ?? `new-${detail.dayId}`}
            startMode={detail.mode}
            activity={detailCard?.card ?? null}
            dayTitle={detailDayTitle}
            currency={currency}
            onClose={closeDetail}
            onSave={(fields) => {
              if (detail.mode === 'add') actions.addActivity(detail.dayId, fields)
              else actions.updateActivity(detail.cardId, fields)
              closeDetail()
            }}
          />
        </Suspense>
      )}

      {conflict && (
        <Suspense fallback={<ModalFallback />}>
          <ConflictModal
            conflict={conflict}
            days={state.days}
            currency={currency}
            onKeepMine={() => resolveConflict('mine')}
            onUseServer={() => resolveConflict('server')}
            onClose={closeConflict}
          />
        </Suspense>
      )}

      {pendingConfirm && (
        <ConfirmDialog
          title={pendingConfirm.title}
          message={pendingConfirm.message}
          confirmLabel={pendingConfirm.confirmLabel}
          onConfirm={() => {
            pendingConfirm.onConfirm()
            closeConfirm()
          }}
          onCancel={closeConfirm}
        />
      )}
    </>
  )
}
