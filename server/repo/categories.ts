import { eq, isNull, max } from 'drizzle-orm'
import type { z } from 'zod'
import type { Category } from '../../shared/types'
import type { categoryInput } from '../../shared/schemas'
import { categories } from '../db/schema'
import type { Db } from '../utils/db'

type Input = z.infer<typeof categoryInput>

export async function createCategory(db: Db, input: Input): Promise<Category> {
  const sibling = input.parentId ? eq(categories.parentId, input.parentId) : isNull(categories.parentId)
  const [m] = await db.select({ m: max(categories.position) }).from(categories).where(sibling)
  const [row] = await db.insert(categories).values({ ...input, position: (m?.m ?? -1) + 1 }).returning()
  return row!
}

export async function updateCategory(db: Db, id: string, patch: Input): Promise<Category | null> {
  const [row] = await db.update(categories).set(patch).where(eq(categories.id, id)).returning()
  return row ?? null
}

export async function deleteCategory(db: Db, id: string): Promise<boolean> {
  return (await db.delete(categories).where(eq(categories.id, id)).returning({ id: categories.id })).length > 0
}
