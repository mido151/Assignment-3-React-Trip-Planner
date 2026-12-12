import { memo, useMemo, useState } from 'react'
import ActivityCard from './ActivityCard.jsx'
import InlineEditor from './InlineEditor.jsx'
import { filterCards, formatDuration, formatMoney, getDayTotals } from '../utils/helpers.js'
import { validateDayTitle } from '../utils/validators.js'

const VIRTUAL_THRESHOLD = 30
const ROW_HEIGHT = 168
const LIST_HEIGHT = 640
const OVERSCAN = 3

function DayColumn({
  day,
  query,
  tag,
  currency,
  dayOptions,
  onOpen,
  onEdit,
  onDelete,
  onAdd,
  onArchive,
  onRename,
  onMove,
  onStep,
}) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [scrollTop, setScrollTop] = useState(0)

  const totals = useMemo(() => getDayTotals(day.cards), [day.cards])
  const visibleCards = useMemo(() => filterCards(day.cards, query, tag), [day.cards, query, tag])
  const isFiltering = query !== '' || tag !== ''
  const isVirtual = visibleCards.length > VIRTUAL_THRESHOLD

  const firstIndex = isVirtual ? Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN) : 0
  const lastIndex = isVirtual
    ? Math.min(visibleCards.length, Math.ceil((scrollTop + LIST_HEIGHT) / ROW_HEIGHT) + OVERSCAN)
    : visibleCards.length
  const renderedCards = visibleCards.slice(firstIndex, lastIndex)

  function handleDragOver(event) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (!isDragOver) setIsDragOver(true)
  }

  function handleDragLeave(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsDragOver(false)
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragOver(false)
    const cardId = event.dataTransfer.getData('text/plain')
    if (!cardId) return
    const targetCard = event.target.closest('[data-card-id]')
    const beforeCardId = targetCard ? targetCard.dataset.cardId : null
    onMove(cardId, day.id, beforeCardId)
  }

  const cardList = renderedCards.map((card) => {
    const index = day.cards.indexOf(card)
    return (
      <li key={card.id} className="h-40 shrink-0">
        <ActivityCard
          card={card}
          dayId={day.id}
          currency={currency}
          dayOptions={dayOptions}
          canMoveUp={index > 0}
          canMoveDown={index < day.cards.length - 1}
          onOpen={onOpen}
          onEdit={onEdit}
          onDelete={onDelete}
          onMove={onMove}
          onStep={onStep}
        />
      </li>
    )
  })

  return (
    <div
      data-day-id={day.id}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex w-full shrink-0 flex-col rounded-lg border-2 bg-paper shadow-sm transition-colors md:w-80 dark:bg-navy ${
        isDragOver
          ? 'border-dashed border-gold bg-gold/10 dark:bg-navy-soft'
          : 'border-navy/15 dark:border-cream/15'
      }`}
    >
      <div className="border-b-2 border-dotted border-navy/25 p-3 dark:border-cream/25">
        <h3 id={`day-title-${day.id}`} className="font-display text-lg text-navy dark:text-gold">
          <InlineEditor
            value={day.title}
            label="day"
            validate={validateDayTitle}
            onSave={(title) => onRename(day.id, title)}
          />
        </h3>
        <p className="mt-1 text-sm text-muted dark:text-muted-dark">
          {formatDuration(totals.minutes)} · {formatMoney(totals.cost, currency)} ·{' '}
          {day.cards.length} {day.cards.length === 1 ? 'activity' : 'activities'}
        </p>
        <div role="status" aria-live="polite">
          {totals.isOverpacked && (
            <p className="mt-2 rounded border-2 border-stamp px-2 py-1 text-sm font-bold text-stamp dark:border-stamp-light dark:text-stamp-light">
              <span aria-hidden="true">⚠ </span>
              Overpacked day: {formatDuration(totals.minutes)} scheduled (limit 12h)
            </p>
          )}
        </div>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => onAdd(day.id)}
            className="rounded bg-navy px-3 py-1 text-sm text-cream hover:bg-navy-soft dark:bg-gold dark:text-navy-deep"
          >
            + Activity
          </button>
          <button
            type="button"
            onClick={() => onArchive(day.id, day.title)}
            className="rounded border border-navy/30 px-3 py-1 text-sm dark:border-cream/30"
          >
            Archive day
          </button>
        </div>
      </div>

      {visibleCards.length === 0 ? (
        <p className="m-3 rounded border-2 border-dashed border-navy/25 p-4 text-center text-sm text-muted dark:border-cream/25 dark:text-muted-dark">
          {isFiltering
            ? 'No activities match your filters in this day.'
            : 'No activities yet. Add one or drag a card here.'}
        </p>
      ) : isVirtual ? (
        <div
          className="overflow-y-auto p-3"
          style={{ height: LIST_HEIGHT }}
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
          role="region"
          aria-label={`${day.title} activities, ${visibleCards.length} cards, scrollable`}
        >
          <ul
            style={{
              paddingTop: firstIndex * ROW_HEIGHT,
              paddingBottom: (visibleCards.length - lastIndex) * ROW_HEIGHT,
            }}
            className="flex flex-col gap-2"
          >
            {cardList}
          </ul>
        </div>
      ) : (
        <ul className="flex flex-col gap-2 p-3">{cardList}</ul>
      )}
    </div>
  )
}

export default memo(DayColumn)
