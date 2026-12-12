export class ApiError extends Error {
  constructor(status, data) {
    super(data?.message ?? `Request failed with status ${status}`)
    this.status = status
    this.data = data
  }
}

async function request(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(response.status, data)
  return data
}

export const sendChange = (change) => request('/api/sync', change)

export const setServerErrors = (settings) => request('/api/dev/errors', settings)
