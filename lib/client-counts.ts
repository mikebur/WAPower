const key = 'wa-power-visitor-v1'
export type Counts = { firstVisits: number, addresses: number }

async function request(visit: boolean): Promise<Counts> {
  const response = await fetch('/api/counts', {
    method: visit ? 'POST' : 'GET',
    headers: visit ? { 'X-WAPower-Visit': '1' } : {},
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  })
  if (!response.ok) throw new Error('Counts unavailable')
  const counts = await response.json() as Counts
  if (![counts.firstVisits, counts.addresses].every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new Error('Invalid totals')
  }
  return counts
}

export function readCounts() {
  return request(false)
}

export async function visit(storage: Storage): Promise<Counts> {
  try {
    if (storage.getItem(key) === '1') return readCounts()
    // Check write access before reporting a visit. Every browser uses the same flag.
    storage.setItem(key, '0')
  } catch {
    return readCounts()
  }
  const counts = await request(true)
  try { storage.setItem(key, '1') } catch { /* Storage may have been revoked. */ }
  return counts
}

export async function initialCounts(): Promise<Counts> {
  const load = () => visit(window.localStorage)
  // Serialize first visits across tabs when Web Locks are available.
  return (navigator.locks ? navigator.locks.request(key, load) : Promise.resolve().then(load))
    .catch(readCounts)
}
