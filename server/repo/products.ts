import { eq } from 'drizzle-orm'
import type { z } from 'zod'
import type { Product, Unit } from '../../shared/types'
import type { productInput, productPatch } from '../../shared/schemas'
import { products, productCategories } from '../db/schema'
import type { Db } from '../utils/db'

type Input = z.infer<typeof productInput>
type Patch = z.infer<typeof productPatch>

async function getProduct(db: Db, id: string): Promise<Product | null> {
  const [p] = await db.select().from(products).where(eq(products.id, id))
  if (!p) return null
  const links = await db.select().from(productCategories).where(eq(productCategories.productId, id))
  return {
    id: p.id,
    drawerId: p.drawerId,
    name: p.name,
    quantity: p.quantity,
    unit: p.unit as Unit | null,
    frozenAt: p.frozenAt,
    expiresAt: p.expiresAt,
    description: p.description,
    categoryIds: links.map(l => l.categoryId),
    colorCategoryId: p.colorCategoryId,
  }
}

const link = (id: string, categoryIds: string[]) =>
  categoryIds.map(categoryId => ({ productId: id, categoryId }))

export async function createProduct(db: Db, input: Input): Promise<Product> {
  const { categoryIds, ...fields } = input
  const id = await db.transaction(async (tx) => {
    const [row] = await tx.insert(products).values(fields).returning({ id: products.id })
    if (categoryIds.length) await tx.insert(productCategories).values(link(row!.id, [...new Set(categoryIds)]))
    return row!.id
  })
  return (await getProduct(db, id))!
}

export async function updateProduct(db: Db, id: string, patch: Patch): Promise<Product | null> {
  const { categoryIds, ...fields } = patch
  const found = await db.transaction(async (tx) => {
    if (categoryIds && fields.colorCategoryId === undefined) {
      const [cur] = await tx.select({ c: products.colorCategoryId }).from(products).where(eq(products.id, id))
      if (cur?.c && !categoryIds.includes(cur.c)) fields.colorCategoryId = null
    }
    const rows = await tx.update(products).set({ ...fields, updatedAt: new Date() }).where(eq(products.id, id)).returning({ id: products.id })
    if (!rows.length) return false
    if (categoryIds) {
      await tx.delete(productCategories).where(eq(productCategories.productId, id))
      if (categoryIds.length) await tx.insert(productCategories).values(link(id, [...new Set(categoryIds)]))
    }
    return true
  })
  return found ? getProduct(db, id) : null
}

export async function deleteProduct(db: Db, id: string): Promise<boolean> {
  return (await db.delete(products).where(eq(products.id, id)).returning({ id: products.id })).length > 0
}
