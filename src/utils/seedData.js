import { TAGS, createActivity, createDay, createId, nowIso } from './helpers.js'

const PLACES = [
  'Khan el-Khalili',
  'Citadel of Saladin',
  'Al-Azhar Park',
  'Coptic Cairo',
  'Karnak Temple',
  'Valley of the Kings',
  'Aswan High Dam',
  'Philae Temple',
  'Abu Simbel',
  'Alexandria Library',
  'Qaitbay Citadel',
  'Siwa Oasis',
  'White Desert',
  'Dahab Blue Hole',
  'Mount Sinai',
]

const ACTIONS = {
  Sightseeing: ['Guided tour of', 'Photo walk at', 'Visit'],
  Food: ['Lunch near', 'Street food at', 'Dinner by'],
  Transit: ['Taxi to', 'Train to', 'Bus to'],
  Hotel: ['Check in near', 'Rest at hotel near', 'Late checkout near'],
}

export function createSeedTrip(activityCount = 520, dayCount = 10) {
  const days = [createDay('Unscheduled Ideas')]
  for (let number = 1; number <= dayCount; number += 1) {
    days.push(createDay(`Day ${number}: ${PLACES[number % PLACES.length]}`))
  }
  for (let index = 0; index < activityCount; index += 1) {
    const tag = TAGS[index % TAGS.length]
    const place = PLACES[(index * 7) % PLACES.length]
    const verb = ACTIONS[tag][index % ACTIONS[tag].length]
    const activity = createActivity({
      title: `${verb} ${place}`,
      notes: `Seeded activity #${index + 1} for performance testing.`,
      duration: 30 + (index % 6) * 15,
      cost: 50 + ((index * 37) % 900),
      tags: index % 5 === 0 && tag !== 'Transit' ? [tag, 'Transit'] : [tag],
    })
    days[index % days.length].cards.push(activity)
  }
  return {
    trip: {
      id: createId(),
      name: 'Grand Egypt Tour (500+ seed)',
      budget: 300000,
      version: 1,
      lastModifiedAt: nowIso(),
    },
    days,
    pending: [],
  }
}
