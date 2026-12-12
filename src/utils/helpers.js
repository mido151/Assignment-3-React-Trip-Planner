export const TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel']

export const CURRENCIES = {
  EGP: { label: 'L.E.', poundsPerUnit: 1 },
  USD: { label: 'USD', poundsPerUnit: 50 },
  EUR: { label: 'EUR', poundsPerUnit: 54 },
}

export const OVERPACKED_MINUTES = 720

export const createId = () => crypto.randomUUID()

export const nowIso = () => new Date().toISOString()

export function formatMoney(amountInPounds, currency) {
  const { label, poundsPerUnit } = CURRENCIES[currency] ?? CURRENCIES.EGP
  const value = (amountInPounds / poundsPerUnit).toFixed(2)
  return `${value} ${label}`
}

export function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes}m`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${minutes}m`
}

export function getDayTotals(cards) {
  const minutes = cards.reduce((sum, card) => sum + card.duration, 0)
  const cost = cards.reduce((sum, card) => sum + card.cost, 0)
  return { minutes, cost, isOverpacked: minutes > OVERPACKED_MINUTES }
}

export function getTripTotals(days) {
  const activeCards = days.filter((day) => !day.archived).flatMap((day) => day.cards)
  const { cost } = getDayTotals(activeCards)
  return { spend: cost, activityCount: activeCards.length }
}

export function filterCards(cards, query, tag) {
  const text = query.trim().toLowerCase()
  return cards.filter((card) => {
    const matchesText =
      text === '' ||
      card.title.toLowerCase().includes(text) ||
      card.notes.toLowerCase().includes(text)
    const matchesTag = tag === '' || card.tags.includes(tag)
    return matchesText && matchesTag
  })
}

export function findCard(days, cardId) {
  for (const day of days) {
    const index = day.cards.findIndex((card) => card.id === cardId)
    if (index !== -1) return { day, index, card: day.cards[index] }
  }
  return null
}

export function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search)
  return { query: params.get('q') ?? '', tag: params.get('tag') ?? '' }
}

export function writeFiltersToUrl({ query, tag }) {
  const params = new URLSearchParams(window.location.search)
  if (query) params.set('q', query)
  else params.delete('q')
  if (tag) params.set('tag', tag)
  else params.delete('tag')
  const search = params.toString()
  const newUrl = `${window.location.pathname}${search ? `?${search}` : ''}`
  if (newUrl !== `${window.location.pathname}${window.location.search}`) {
    window.history.replaceState(null, '', newUrl)
  }
}

export function isTypingTarget(element) {
  if (!element) return false
  const tagName = element.tagName
  return (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    tagName === 'SELECT' ||
    element.isContentEditable
  )
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function focusFirst(container) {
  const first = container?.querySelector(FOCUSABLE)
  first?.focus()
}

export function trapFocus(event, container, onClose) {
  if (!container) return
  if (event.key === 'Escape') {
    event.preventDefault()
    onClose()
    return
  }
  if (event.key !== 'Tab') return
  const items = [...container.querySelectorAll(FOCUSABLE)]
  if (items.length === 0) return
  const first = items[0]
  const last = items[items.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  } else if (!container.contains(document.activeElement)) {
    event.preventDefault()
    first.focus()
  }
}

export function createActivity({ title, notes = '', duration, cost, tags = [] }) {
  return {
    id: createId(),
    title,
    notes,
    duration,
    cost,
    tags,
    version: 1,
    lastModifiedAt: nowIso(),
  }
}

export function createDay(title) {
  return { id: createId(), title, archived: false, version: 1, lastModifiedAt: nowIso(), cards: [] }
}

export function createStarterTrip() {
  const ideas = createDay('Unscheduled Ideas')
  ideas.cards = [
    createActivity({
      title: 'Felucca ride at sunset',
      notes: 'Ask the hotel for a trusted boat.',
      duration: 60,
      cost: 300,
      tags: ['Sightseeing'],
    }),
  ]
  const arrival = createDay('Day 1: Arrival')
  arrival.cards = [
    createActivity({
      title: 'Airport transfer',
      notes: 'Driver waits at gate 2.',
      duration: 60,
      cost: 450,
      tags: ['Transit'],
    }),
    createActivity({
      title: 'Check in at Nile View Hotel',
      notes: 'Booking code in email.',
      duration: 30,
      cost: 2500,
      tags: ['Hotel'],
    }),
    createActivity({
      title: 'Koshary dinner downtown',
      notes: 'Try the famous place near Tahrir.',
      duration: 90,
      cost: 200,
      tags: ['Food'],
    }),
  ]
  const museums = createDay('Day 2: Pyramids & Museum')
  museums.cards = [
    createActivity({
      title: 'Giza Pyramids tour',
      notes: 'Bring water and a hat.',
      duration: 240,
      cost: 1200,
      tags: ['Sightseeing', 'Transit'],
    }),
    createActivity({
      title: 'Grand Egyptian Museum',
      notes: 'Book tickets online.',
      duration: 180,
      cost: 1500,
      tags: ['Sightseeing'],
    }),
  ]
  return {
    trip: {
      id: createId(),
      name: 'Cairo Adventure',
      budget: 10000,
      version: 1,
      lastModifiedAt: nowIso(),
    },
    days: [ideas, arrival, museums],
    pending: [],
  }
}

export function recordRender(id, phase, actualDuration, baseDuration) {
  if (!import.meta.env.DEV) return
  window.renderLog = window.renderLog ?? []
  window.renderLog.push({
    id,
    phase,
    actualDuration: Number(actualDuration.toFixed(2)),
    baseDuration: Number(baseDuration.toFixed(2)),
    at: Math.round(performance.now()),
  })
}

export function downloadRenderLog() {
  const blob = new Blob([JSON.stringify(window.renderLog ?? [], null, 2)], {
    type: 'application/json',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'profiler-export.json'
  link.click()
  URL.revokeObjectURL(link.href)
}
