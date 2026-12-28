import { sql } from 'drizzle-orm'
import { check, integer, sqliteTable } from 'drizzle-orm/sqlite-core'

// A fixed key permits one row for the whole site. There are no event records.
export const totals = sqliteTable('usage_totals', {
  id: integer('id').primaryKey(),
  firstVisits: integer('visitors').notNull().default(0),
  addresses: integer('addresses').notNull().default(0),
}, table => [check('singleton', sql`${table.id} = 1`)])
