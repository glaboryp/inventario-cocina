import { describe, it, expect, beforeEach } from 'vitest'
import { createTestDb } from '../helpers/db'
import { getInventory } from '../../server/repo/inventory'
import { freezers, drawers, categories, products, productCategories } from '../../server/db/schema'
import type { Db } from '../../server/utils/db'

let db: Db
beforeEach(async () => { db = await createTestDb() })

describe('getInventory', () => {
  it('returns empty collections on an empty database', async () => {
    expect(await getInventory(db)).toEqual({ freezers: [], drawers: [], categories: [], products: [] })
  })

  it('orders freezers by position and products alphabetically with their categories', async () => {
    await db.insert(freezers).values([{ name: 'B', position: 1 }, { name: 'A', position: 0 }])
    const [fz] = await db.select().from(freezers)
    const [dr] = await db.insert(drawers).values({ freezerId: fz!.id, name: 'Cajón 1' }).returning()
    const [c1, c2] = await db.insert(categories).values([{ name: 'Verdura', color: '#00ff00' }, { name: 'Sopa', color: '#ff0000' }]).returning()
    const [zan, ace] = await db.insert(products).values([{ drawerId: dr!.id, name: 'Zanahoria' }, { drawerId: dr!.id, name: 'acelga', quantity: 2, unit: 'g', expiresAt: '2027-01-31' }]).returning()
    await db.insert(productCategories).values([
      { productId: ace!.id, categoryId: c1!.id },
      { productId: ace!.id, categoryId: c2!.id },
    ])

    const inv = await getInventory(db)
    expect(inv.freezers.map(f => f.name)).toEqual(['A', 'B'])
    expect(inv.products.map(p => p.name)).toEqual(['acelga', 'Zanahoria'])
    const acelga = inv.products[0]!
    expect(acelga.categoryIds).toHaveLength(2)
    expect(acelga).toMatchObject({ quantity: 2, unit: 'g', expiresAt: '2027-01-31', frozenAt: null })
    expect(inv.products[1]!.categoryIds).toEqual([])
    expect(zan!.id).toBe(inv.products[1]!.id)
  })
})
