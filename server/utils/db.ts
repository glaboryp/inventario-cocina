import { drizzle } from 'drizzle-orm/postgres-js'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import postgres from 'postgres'
import * as schema from '../db/schema'

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>

let db: Db | undefined

export function useDb(): Db {
  return (db ??= drizzle(postgres(process.env.DATABASE_URL!, { prepare: false }), { schema }))
}
