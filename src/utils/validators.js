import { TAGS } from './helpers.js'

export function validateActivity({ title, duration, cost, tags }) {
  const errors = {}
  if (title.trim() === '') errors.title = 'Title is required.'
  else if (title.trim().length > 80) errors.title = 'Title must be 80 characters or less.'
  if (!Number.isInteger(duration) || duration < 1 || duration > 1440) {
    errors.duration = 'Duration must be a whole number from 1 to 1440 minutes.'
  }
  if (!Number.isFinite(cost) || cost < 0) errors.cost = 'Cost must be 0 or more.'
  if (!tags.every((tag) => TAGS.includes(tag))) errors.tags = 'Unknown tag selected.'
  return errors
}

export function validateDayTitle(title) {
  if (title.trim() === '') return 'Day name is required.'
  if (title.trim().length > 40) return 'Day name must be 40 characters or less.'
  return ''
}

export function validateBudget(value) {
  const budget = Number(value)
  if (value === '' || !Number.isFinite(budget) || budget < 0) return 'Budget must be 0 or more.'
  return ''
}

export function isValidTripData(data) {
  return Boolean(
    data &&
    data.trip &&
    typeof data.trip.name === 'string' &&
    Array.isArray(data.days) &&
    data.days.every((day) => typeof day.id === 'string' && Array.isArray(day.cards)),
  )
}
