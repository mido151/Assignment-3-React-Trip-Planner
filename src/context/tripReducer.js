import { findCard, nowIso } from '../utils/helpers.js'

const HISTORY_LIMIT = 50

export const initialState = {
  status: 'loading',
  trip: null,
  days: [],
  pending: [],
  past: [],
  future: [],
}

function withHistory(state, changes) {
  const snapshot = { trip: state.trip, days: state.days }
  return {
    ...state,
    ...changes,
    past: [...state.past, snapshot].slice(-HISTORY_LIMIT),
    future: [],
  }
}

function updateDay(days, dayId, update) {
  return days.map((day) => (day.id === dayId ? update(day) : day))
}

function touch(entity) {
  return { ...entity, lastModifiedAt: nowIso() }
}

function insertCard(cards, card, beforeCardId) {
  const index = beforeCardId ? cards.findIndex((item) => item.id === beforeCardId) : -1
  if (index === -1) return [...cards, card]
  return [...cards.slice(0, index), card, ...cards.slice(index)]
}

function removeCard(days, cardId) {
  return days.map((day) => ({ ...day, cards: day.cards.filter((card) => card.id !== cardId) }))
}

function applySync(state, change, saved) {
  const syncFields = { version: saved.version, lastModifiedAt: saved.lastModifiedAt }
  if (change.kind === 'trip') return { ...state, trip: { ...state.trip, ...syncFields } }
  if (change.kind === 'day') {
    return { ...state, days: updateDay(state.days, saved.id, (day) => ({ ...day, ...syncFields })) }
  }
  const found = findCard(state.days, saved.id)
  if (!found) return state
  return {
    ...state,
    days: updateDay(state.days, found.day.id, (day) => ({
      ...day,
      cards: day.cards.map((card) => (card.id === saved.id ? { ...card, ...syncFields } : card)),
    })),
  }
}

export function tripReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return {
        ...initialState,
        status: 'ready',
        trip: action.data.trip,
        days: action.data.days,
        pending: action.data.pending ?? [],
      }

    case 'REPLACE_TRIP':
      return withHistory(state, { trip: action.data.trip, days: action.data.days })

    case 'UPDATE_TRIP':
      return withHistory(state, { trip: touch({ ...state.trip, ...action.changes }) })

    case 'ADD_DAY':
      return withHistory(state, { days: [...state.days, action.day] })

    case 'RENAME_DAY':
      return withHistory(state, {
        days: updateDay(state.days, action.dayId, (day) => touch({ ...day, title: action.title })),
      })

    case 'SET_DAY_ARCHIVED':
      return withHistory(state, {
        days: updateDay(state.days, action.dayId, (day) =>
          touch({ ...day, archived: action.archived }),
        ),
      })

    case 'ADD_ACTIVITY':
      return withHistory(state, {
        days: updateDay(state.days, action.dayId, (day) => ({
          ...day,
          cards: [...day.cards, action.activity],
        })),
      })

    case 'UPDATE_ACTIVITY': {
      const found = findCard(state.days, action.activity.id)
      if (!found) return state
      return withHistory(state, {
        days: updateDay(state.days, found.day.id, (day) => ({
          ...day,
          cards: day.cards.map((card) => (card.id === action.activity.id ? action.activity : card)),
        })),
      })
    }

    case 'DELETE_ACTIVITY':
      return withHistory(state, { days: removeCard(state.days, action.cardId) })

    case 'MOVE_ACTIVITY': {
      const found = findCard(state.days, action.cardId)
      if (!found || action.cardId === action.beforeCardId) return state
      const movedCard = touch(found.card)
      const days = updateDay(removeCard(state.days, action.cardId), action.toDayId, (day) => ({
        ...day,
        cards: insertCard(day.cards, movedCard, action.beforeCardId),
      }))
      return withHistory(state, { days })
    }

    case 'APPLY_SERVER_ACTIVITY': {
      const { dayId, ...activity } = action.activity
      const days = updateDay(removeCard(state.days, activity.id), dayId, (day) => ({
        ...day,
        cards: [...day.cards, activity],
      }))
      return withHistory(state, { days })
    }

    case 'MARK_SYNCED':
      return applySync(state, action.change, action.saved)

    case 'RESTORE':
      return {
        ...state,
        trip: action.snapshot.trip,
        days: action.snapshot.days,
        past: state.past.slice(0, -1),
      }

    case 'QUEUE_ADD':
      return { ...state, pending: [...state.pending, action.change] }

    case 'QUEUE_REMOVE':
      return {
        ...state,
        pending: state.pending.filter((change) => change.changeId !== action.changeId),
      }

    case 'UNDO': {
      if (state.past.length === 0) return state
      const previous = state.past[state.past.length - 1]
      return {
        ...state,
        trip: previous.trip,
        days: previous.days,
        past: state.past.slice(0, -1),
        future: [{ trip: state.trip, days: state.days }, ...state.future],
      }
    }

    case 'REDO': {
      if (state.future.length === 0) return state
      const [next, ...rest] = state.future
      return {
        ...state,
        trip: next.trip,
        days: next.days,
        past: [...state.past, { trip: state.trip, days: state.days }],
        future: rest,
      }
    }

    default:
      return state
  }
}
