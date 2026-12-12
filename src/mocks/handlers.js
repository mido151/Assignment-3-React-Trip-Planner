import { http, HttpResponse, delay } from 'msw'

const LATENCY_MS = 700
const serverRecords = new Map()
const errorSettings = { fail500: false, fail409: false }

function makeServerCopy(change) {
  const { entity } = change
  return {
    ...entity,
    title: `${entity.title} (edited on another device)`,
    cost: entity.cost + 100,
    duration: entity.duration + 30,
    dayId: change.previousDayId ?? entity.dayId,
    version: entity.version + 1,
    lastModifiedAt: new Date().toISOString(),
  }
}

export const handlers = [
  http.post('/api/dev/errors', async ({ request }) => {
    Object.assign(errorSettings, await request.json())
    return HttpResponse.json(errorSettings)
  }),

  http.post('/api/sync', async ({ request }) => {
    const change = await request.json()
    await delay(LATENCY_MS)

    if (errorSettings.fail500) {
      return HttpResponse.json({ message: 'Simulated server error' }, { status: 500 })
    }

    const key = `${change.kind}:${change.entity.id}`
    const isActivityUpdate = change.kind === 'activity' && change.op === 'upsert'

    if (errorSettings.fail409 && isActivityUpdate && !change.force) {
      const serverVersion = makeServerCopy(change)
      serverRecords.set(key, serverVersion)
      return HttpResponse.json(
        { message: 'Version mismatch', server: serverVersion },
        { status: 409 },
      )
    }

    if (change.op === 'delete') {
      serverRecords.delete(key)
      return HttpResponse.json({ id: change.entity.id, deleted: true })
    }

    const stored = serverRecords.get(key)
    const saved = {
      ...change.entity,
      version: Math.max(stored?.version ?? 0, change.entity.version) + 1,
      lastModifiedAt: new Date().toISOString(),
    }
    serverRecords.set(key, saved)
    return HttpResponse.json(saved)
  }),
]
