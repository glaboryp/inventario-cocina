import { count } from 'drizzle-orm'
import { freezers, drawers, categories, products, productCategories } from '../db/schema'
import type { Db } from '../utils/db'
import type { ImportPlan } from './frizor'

const insertChunked = async <T>(rows: T[], insert: (chunk: T[]) => PromiseLike<unknown>) => {
  for (let i = 0; i < rows.length; i += 500) await insert(rows.slice(i, i + 500))
}

export async function writeImport(db: Db, plan: ImportPlan): Promise<void> {
  await db.transaction(async tx => {
    const counts = await Promise.all([freezers, categories, products].map(t => tx.select({ n: count() }).from(t)))
    if (counts.some(([row]) => (row?.n ?? 0) > 0)) throw new Error('La base de datos no está vacía')
    await insertChunked(plan.freezers, c => tx.insert(freezers).values(c))
    await insertChunked(plan.drawers, c => tx.insert(drawers).values(c))
    const roots = plan.categories.filter(c => c.parentId === null)
    const children = plan.categories.filter(c => c.parentId !== null)
    await insertChunked(roots, c => tx.insert(categories).values(c))
    await insertChunked(children, c => tx.insert(categories).values(c))
    await insertChunked(plan.products, c => tx.insert(products).values(c))
    const links = plan.products.flatMap(p => p.categoryIds.map(categoryId => ({ productId: p.id, categoryId })))
    await insertChunked(links, c => tx.insert(productCategories).values(c))
  })
}
