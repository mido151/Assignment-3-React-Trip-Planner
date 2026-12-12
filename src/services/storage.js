const TRIP_KEY = 'trip-planner-data'
const PREFS_KEY = 'trip-planner-prefs'
const LOAD_DELAY_MS = 400

export function loadTripData() {
  return new Promise((resolve) => {
    setTimeout(() => {
      try {
        const text = localStorage.getItem(TRIP_KEY)
        resolve(text ? JSON.parse(text) : null)
      } catch {
        resolve(null)
      }
    }, LOAD_DELAY_MS)
  })
}

export function saveTripData(data) {
  try {
    localStorage.setItem(TRIP_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY)) ?? {}
  } catch {
    return {}
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    return
  }
}
