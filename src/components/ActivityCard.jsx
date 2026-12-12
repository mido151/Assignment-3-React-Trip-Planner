import { memo } from 'react'
import { formatDuration, formatMoney } from '../utils/helpers.js'

const iconButton =
  'flex h-8 min-w-8 items-center justify-center rounded border border-navy/25 px-1.5 text-sm hover:border-navy disabled:opacity-40 dark:border-cream/25 dark:hover:border-cream'

function ActivityCard({
  card,
  dayId,
  currency,
  dayOptions,
  canMoveUp,
  canMoveDown,
  onOpen,
  onEdit,
  onDelete,
  onMove,
  onStep,
}) {
  function handleDragStart(event) {
    event.dataTransfer.setData('text/plain', card.id)
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div
      draggable="true"
      onDragStart={handleDragStart}
      data-card-id={card.id}
      className="flex h-full cursor-grab flex-col justify-between rounded-md border border-navy/20 bg-cream p-2.5 shadow-sm hover:shadow-md active:cursor-grabbing dark:border-cream/20 dark:bg-navy-deep"
    >
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(card.id)}
            className="truncate text-left font-semibold hover:underline"
          >
            {card.title}
          </button>
          <span className="shrink-0 text-xs text-muted dark:text-muted-dark" title="Version">
            v{card.version}
          </span>
        </div>
        <p className="text-sm text-muted dark:text-muted-dark">
          {formatDuration(card.duration)} · {formatMoney(card.cost, currency)}
        </p>
        <ul className="mt-1 flex flex-wrap gap-1" aria-label="Tags">
          {card.tags.map((tag) => (
            <li
              key={tag}
              className="-rotate-2 rounded border border-dashed border-stamp px-1.5 text-xs font-bold tracking-wide text-stamp uppercase dark:border-stamp-light dark:text-stamp-light"
            >
              {tag}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          className={iconButton}
          onClick={() => onStep(card.id, -1)}
          disabled={!canMoveUp}
          aria-label={`Move ${card.title} up`}
        >
          ↑
        </button>
        <button
          type="button"
          className={iconButton}
          onClick={() => onStep(card.id, 1)}
          disabled={!canMoveDown}
          aria-label={`Move ${card.title} down`}
        >
          ↓
        </button>
        <select
          value={dayId}
          onChange={(event) => onMove(card.id, event.target.value, null)}
          aria-label={`Move ${card.title} to another day`}
          className="h-8 min-w-0 flex-1 rounded border border-navy/25 bg-paper px-1 text-xs dark:border-cream/25 dark:bg-navy-soft"
        >
          {dayOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={iconButton}
          onClick={() => onEdit(card.id)}
          aria-label={`Edit ${card.title}`}
        >
          ✎
        </button>
        <button
          type="button"
          className={`${iconButton} text-stamp dark:text-stamp-light`}
          onClick={() => onDelete(card.id, card.title)}
          aria-label={`Delete ${card.title}`}
        >
          ✕
        </button>
      </div>
    </div>
  )
}

export default memo(ActivityCard)
