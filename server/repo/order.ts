import { and, eq, type SQL } from 'drizzle-orm'
import { freezers, drawers, categories } from '../db/schema'
import type { Db } from '../utils/db'

const tables = { freezers, drawers, categories }

export async function reorder(db: Db, table: keyof typeof tables, ids: string[], scope?: SQL): Promise<void> {
  const t = tables[table]
  await db.transaction(async (tx) => {
    for (const [position, id] of ids.entries()) {
      await tx.update(t).set({ position }).where(and(eq(t.id, id), scope))
    }
  })
}
