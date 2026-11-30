import { eq, max } from 'drizzle-orm'
import type { z } from 'zod'
import type { Freezer } from '../../shared/types'
import type { freezerInput } from '../../shared/schemas'
import { freezers } from '../db/schema'
import type { Db } from '../utils/db'

type Input = z.infer<typeof freezerInput>

export async function createFreezer(db: Db, input: Input): Promise<Freezer> {
  const [m] = await db.select({ m: max(freezers.position) }).from(freezers)
  const [row] = await db.insert(freezers).values({ ...input, position: (m?.m ?? -1) + 1 }).returning()
  return row!
}

export async function updateFreezer(db: Db, id: string, patch: Input): Promise<Freezer | null> {
  const [row] = await db.update(freezers).set(patch).where(eq(freezers.id, id)).returning()
  return row ?? null
}

export async function deleteFreezer(db: Db, id: string): Promise<boolean> {
  return (await db.delete(freezers).where(eq(freezers.id, id)).returning({ id: freezers.id })).length > 0
}
