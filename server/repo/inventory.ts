import { asc } from 'drizzle-orm'
import type { Inventory, Unit } from '../../shared/types'
import { freezers, drawers, categories, products, productCategories } from '../db/schema'
import type { Db } from '../utils/db'

export async function getInventory(db: Db): Promise<Inventory> {
  const [fz, dr, cat, prod, links] = await Promise.all([
    db.select().from(freezers).orderBy(asc(freezers.position)),
    db.select().from(drawers).orderBy(asc(drawers.position)),
    db.select().from(categories).orderBy(asc(categories.position)),
    db.select().from(products),
    db.select().from(productCategories),
  ])
  const freezerIds = new Set(fz.map(f => f.id))
  const dw = dr.filter(d => freezerIds.has(d.freezerId))
  const drawerIds = new Set(dw.map(d => d.id))
  const byProduct = new Map<string, string[]>()
  for (const l of links) byProduct.set(l.productId, [...(byProduct.get(l.productId) ?? []), l.categoryId])
  return {
    freezers: fz,
    drawers: dw,
    categories: cat,
    products: prod
      .filter(p => drawerIds.has(p.drawerId))
      .map(p => ({
        id: p.id,
        drawerId: p.drawerId,
        name: p.name,
        quantity: p.quantity,
        unit: p.unit as Unit | null,
        frozenAt: p.frozenAt,
        expiresAt: p.expiresAt,
        description: p.description,
        categoryIds: byProduct.get(p.id) ?? [],
        colorCategoryId: p.colorCategoryId,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es')),
  }
}
