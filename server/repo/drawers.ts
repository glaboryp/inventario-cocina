import { eq, max } from 'drizzle-orm'
import type { z } from 'zod'
import type { Drawer } from '../../shared/types'
import type { drawerInput, drawerPatch } from '../../shared/schemas'
import { drawers } from '../db/schema'
import type { Db } from '../utils/db'

export async function createDrawer(db: Db, input: z.infer<typeof drawerInput>): Promise<Drawer> {
  const [m] = await db.select({ m: max(drawers.position) }).from(drawers).where(eq(drawers.freezerId, input.freezerId))
  const [row] = await db.insert(drawers).values({ ...input, position: (m?.m ?? -1) + 1 }).returning()
  return row!
}

export async function updateDrawer(db: Db, id: string, patch: z.infer<typeof drawerPatch>): Promise<Drawer | null> {
  if (!Object.keys(patch).length) return (await db.select().from(drawers).where(eq(drawers.id, id)))[0] ?? null
  const [row] = await db.update(drawers).set(patch).where(eq(drawers.id, id)).returning()
  return row ?? null
}

export async function deleteDrawer(db: Db, id: string): Promise<boolean> {
  return (await db.delete(drawers).where(eq(drawers.id, id)).returning({ id: drawers.id })).length > 0
}

export { and }
