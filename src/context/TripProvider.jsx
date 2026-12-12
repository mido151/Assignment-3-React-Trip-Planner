import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { initialState, tripReducer } from './tripReducer.js'
import { loadTripData, saveTripData } from '../services/storage.js'
import { sendChange } from '../services/api.js'
import { isValidTripData } from '../utils/validators.js'
import {
  createActivity,
  createDay,
  createId,
  createStarterTrip,
  findCard,
  nowIso,
} from '../utils/helpers.js'

const SYNC_INTERVAL_MS = 30000

const TripContext = createContext(null)

export function useTrip() {
  return useContext(TripContext)
}

export function TripProvider({ children }) {
  const [state, dispatch] = useReducer(tripReducer, initialState)
  const [toasts, setToasts] = useState([])
  const [conflict, setConflict] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const latestState = useRef(state)
  const isSyncing = useRef(false)

  useEffect(() => {
    latestState.current = state
  }, [state])

  useEffect(() => {
    let cancelled = false
    loadTripData().then((saved) => {
      if (cancelled) return
      dispatch({ type: 'HYDRATE', data: isValidTripData(saved) ? saved : createStarterTrip() })
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (state.status !== 'ready') return
    saveTripData({ trip: state.trip, days: state.days, pending: state.pending })
  }, [state.status, state.trip, state.days, state.pending])

  const notify = useCallback((message, type = 'info') => {
    setToasts((list) => [...list, { id: createId(), message, type }])
  }, [])

  const dismissToast = useCallback((toastId) => {
    setToasts((list) => list.filter((toast) => toast.id !== toastId))
  }, [])

  const announce = useCallback((message) => {
    setAnnouncement(`${message} (${new Date().toLocaleTimeString()})`)
  }, [])

  const saveOptimistically = useCallback(
    async (action, change) => {
      const snapshot = { trip: latestState.current.trip, days: latestState.current.days }
      dispatch(action)
      const queuedChange = { ...change, changeId: createId() }

      if (!navigator.onLine) {
        dispatch({ type: 'QUEUE_ADD', change: queuedChange })
        return
      }

      try {
        const saved = await sendChange(queuedChange)
        dispatch({ type: 'MARK_SYNCED', change: queuedChange, saved })
      } catch (error) {
        if (error.status === 409) {
          setConflict({ change: queuedChange, server: error.data.server })
        } else if (error.status) {
          dispatch({ type: 'RESTORE', snapshot })
          notify(`Save failed (HTTP ${error.status}). Your change was rolled back.`, 'error')
        } else {
          dispatch({ type: 'QUEUE_ADD', change: queuedChange })
        }
      }
    },
    [notify],
  )

  const flushQueue = useCallback(async () => {
    if (!navigator.onLine || isSyncing.current) return
    isSyncing.current = true
    for (const change of latestState.current.pending) {
      try {
        const saved = await sendChange(change)
        dispatch({ type: 'QUEUE_REMOVE', changeId: change.changeId })
        dispatch({ type: 'MARK_SYNCED', change, saved })
      } catch (error) {
        if (error.status === 409) {
          dispatch({ type: 'QUEUE_REMOVE', changeId: change.changeId })
          setConflict({ change, server: error.data.server })
        }
        break
      }
    }
    isSyncing.current = false
  }, [])

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      flushQueue()
    }
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    const timer = setInterval(flushQueue, SYNC_INTERVAL_MS)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearInterval(timer)
    }
  }, [flushQueue])

  const resolveConflict = useCallback(
    async (choice) => {
      const current = conflict
      setConflict(null)
      if (!current || choice === 'later') return

      if (choice === 'server') {
        dispatch({ type: 'APPLY_SERVER_ACTIVITY', activity: current.server })
        notify('Server version applied.')
        return
      }

      const found = findCard(latestState.current.days, current.change.entity.id)
      if (!found) return
      const entity = { ...found.card, dayId: found.day.id, version: current.server.version }
      try {
        const saved = await sendChange({ ...current.change, entity, force: true })
        dispatch({ type: 'MARK_SYNCED', change: current.change, saved })
        notify('Your version was saved to the server.')
      } catch {
        notify('Could not save your version. Please try again later.', 'error')
      }
    },
    [conflict, notify],
  )

  const updateTrip = useCallback(
    (changes) => {
      const trip = { ...latestState.current.trip, ...changes, lastModifiedAt: nowIso() }
      saveOptimistically(
        { type: 'UPDATE_TRIP', changes },
        { kind: 'trip', op: 'upsert', entity: trip },
      )
    },
    [saveOptimistically],
  )

  const addDay = useCallback(
    (title) => {
      const day = createDay(title)
      saveOptimistically({ type: 'ADD_DAY', day }, { kind: 'day', op: 'upsert', entity: day })
      announce(`Added day ${title}.`)
    },
    [saveOptimistically, announce],
  )

  const renameDay = useCallback(
    (dayId, title) => {
      const day = latestState.current.days.find((item) => item.id === dayId)
      saveOptimistically(
        { type: 'RENAME_DAY', dayId, title },
        { kind: 'day', op: 'upsert', entity: { ...day, title, cards: undefined } },
      )
    },
    [saveOptimistically],
  )

  const setDayArchived = useCallback(
    (dayId, archived) => {
      const day = latestState.current.days.find((item) => item.id === dayId)
      saveOptimistically(
        { type: 'SET_DAY_ARCHIVED', dayId, archived },
        { kind: 'day', op: 'upsert', entity: { ...day, archived, cards: undefined } },
      )
      announce(`${day.title} ${archived ? 'archived' : 'restored'}.`)
    },
    [saveOptimistically, announce],
  )

  const addActivity = useCallback(
    (dayId, fields) => {
      const activity = createActivity(fields)
      saveOptimistically(
        { type: 'ADD_ACTIVITY', dayId, activity },
        { kind: 'activity', op: 'upsert', entity: { ...activity, dayId } },
      )
      announce(`Added activity ${activity.title}.`)
    },
    [saveOptimistically, announce],
  )

  const updateActivity = useCallback(
    (cardId, fields) => {
      const found = findCard(latestState.current.days, cardId)
      if (!found) return
      const activity = { ...found.card, ...fields, lastModifiedAt: nowIso() }
      saveOptimistically(
        { type: 'UPDATE_ACTIVITY', activity },
        { kind: 'activity', op: 'upsert', entity: { ...activity, dayId: found.day.id } },
      )
    },
    [saveOptimistically],
  )

  const deleteActivity = useCallback(
    (cardId) => {
      const found = findCard(latestState.current.days, cardId)
      if (!found) return
      saveOptimistically(
        { type: 'DELETE_ACTIVITY', cardId },
        { kind: 'activity', op: 'delete', entity: { id: cardId } },
      )
      announce(`Deleted activity ${found.card.title}.`)
    },
    [saveOptimistically, announce],
  )

  const moveActivity = useCallback(
    (cardId, toDayId, beforeCardId = null) => {
      const { days } = latestState.current
      const found = findCard(days, cardId)
      const targetDay = days.find((day) => day.id === toDayId)
      if (!found || !targetDay || cardId === beforeCardId) return
      saveOptimistically(
        { type: 'MOVE_ACTIVITY', cardId, toDayId, beforeCardId },
        {
          kind: 'activity',
          op: 'upsert',
          entity: { ...found.card, dayId: toDayId, lastModifiedAt: nowIso() },
          previousDayId: found.day.id,
        },
      )
      announce(`Moved ${found.card.title} to ${targetDay.title}.`)
    },
    [saveOptimistically, announce],
  )

  const moveActivityByStep = useCallback(
    (cardId, step) => {
      const found = findCard(latestState.current.days, cardId)
      if (!found) return
      const { cards } = found.day
      if (step < 0 && found.index > 0) {
        moveActivity(cardId, found.day.id, cards[found.index - 1].id)
      } else if (step > 0 && found.index < cards.length - 1) {
        moveActivity(cardId, found.day.id, cards[found.index + 2]?.id ?? null)
      }
    },
    [moveActivity],
  )

  const replaceTrip = useCallback(
    (data, message) => {
      dispatch({ type: 'REPLACE_TRIP', data })
      announce(message)
    },
    [announce],
  )

  const undo = useCallback(() => {
    if (latestState.current.past.length === 0) return
    dispatch({ type: 'UNDO' })
    announce('Undo.')
  }, [announce])

  const redo = useCallback(() => {
    if (latestState.current.future.length === 0) return
    dispatch({ type: 'REDO' })
    announce('Redo.')
  }, [announce])

  const actions = useMemo(
    () => ({
      updateTrip,
      addDay,
      renameDay,
      setDayArchived,
      addActivity,
      updateActivity,
      deleteActivity,
      moveActivity,
      moveActivityByStep,
      replaceTrip,
      undo,
      redo,
      flushQueue,
    }),
    [
      updateTrip,
      addDay,
      renameDay,
      setDayArchived,
      addActivity,
      updateActivity,
      deleteActivity,
      moveActivity,
      moveActivityByStep,
      replaceTrip,
      undo,
      redo,
      flushQueue,
    ],
  )

  const value = useMemo(
    () => ({
      state,
      actions,
      isOnline,
      toasts,
      dismissToast,
      notify,
      conflict,
      resolveConflict,
      announcement,
      announce,
    }),
    [
      state,
      actions,
      isOnline,
      toasts,
      dismissToast,
      notify,
      conflict,
      resolveConflict,
      announcement,
      announce,
    ],
  )

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>
}
