import { sql } from 'drizzle-orm'
import { getDb } from './index'
import { totals } from './schema'

const fields = { firstVisits: totals.firstVisits, addresses: totals.addresses }

export async function readCounts() {
  return (await getDb().select(fields).from(totals).get()) ?? { firstVisits: 0, addresses: 0 }
}

// Both the first write and concurrent increments are atomic. Only the server
// chooses the column. No request data is passed into this function.
export function increment(column: keyof typeof fields) {
  return getDb().insert(totals).values({ id: 1, [column]: 1 })
    .onConflictDoUpdate({
      target: totals.id,
      set: { [column]: sql`${fields[column]} + 1` },
    }).returning(fields).get()
}
