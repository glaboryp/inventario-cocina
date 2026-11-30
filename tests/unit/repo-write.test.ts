import { describe, it, expect, beforeEach } from 'vitest'
import { eq } from 'drizzle-orm'
import { createTestDb } from '../helpers/db'
import { getInventory } from '../../server/repo/inventory'
import { createFreezer } from '../../server/repo/freezers'
import { createDrawer, deleteDrawer } from '../../server/repo/drawers'
import { createCategory, deleteCategory } from '../../server/repo/categories'
import { createProduct, updateProduct } from '../../server/repo/products'
import { reorder } from '../../server/repo/order'
import { drawers } from '../../server/db/schema'
import type { Db } from '../../server/utils/db'

const empty = { quantity: null, unit: null, frozenAt: null, expiresAt: null, description: null, categoryIds: [] }
let db: Db
beforeEach(async () => { db = await createTestDb() })

describe('write repo', () => {
  it('creates a product with two categories and reads it back', async () => {
    const fz = await createFreezer(db, { name: 'F1' })
    const dr = await createDrawer(db, { freezerId: fz.id, name: 'C1' })
    const a = await createCategory(db, { name: 'Carnes', color: '#ff0000', parentId: null })
    const b = await createCategory(db, { name: 'Cerdo', color: '#aa0000', parentId: a.id })
    const p = await createProduct(db, { ...empty, drawerId: dr.id, name: 'Lomo', quantity: 2, unit: 'unidades', categoryIds: [a.id, b.id] })
    const inv = await getInventory(db)
    expect(inv.products).toEqual([p])
    expect([...p.categoryIds].sort()).toEqual([a.id, b.id].sort())
  })

  it('assigns position as max + 1 among siblings', async () => {
    const f1 = await createFreezer(db, { name: 'F1' })
    const f2 = await createFreezer(db, { name: 'F2' })
    expect([f1.position, f2.position]).toEqual([0, 1])
    await createDrawer(db, { freezerId: f1.id, name: 'a' })
    expect((await createDrawer(db, { freezerId: f2.id, name: 'b' })).position).toBe(0)
    const root = await createCategory(db, { name: 'R', color: '#000000', parentId: null })
    expect((await createCategory(db, { name: 'S', color: '#000000', parentId: root.id })).position).toBe(0)
    expect((await createCategory(db, { name: 'R2', color: '#000000', parentId: null })).position).toBe(1)
  })

  it('moves a product and replaces its categories; unknown id returns null', async () => {
    const fz = await createFreezer(db, { name: 'F1' })
    const d1 = await createDrawer(db, { freezerId: fz.id, name: 'C1' })
    const d2 = await createDrawer(db, { freezerId: fz.id, name: 'C2' })
    const a = await createCategory(db, { name: 'A', color: '#111111', parentId: null })
    const b = await createCategory(db, { name: 'B', color: '#222222', parentId: null })
    const p = await createProduct(db, { ...empty, drawerId: d1.id, name: 'X', categoryIds: [a.id] })
    const up = await updateProduct(db, p.id, { drawerId: d2.id, categoryIds: [b.id] })
    expect(up).toMatchObject({ drawerId: d2.id, name: 'X', categoryIds: [b.id] })
    expect(await updateProduct(db, '00000000-0000-4000-8000-000000000000', { name: 'Y' })).toBeNull()
  })

  it('deleteDrawer removes its products', async () => {
    const fz = await createFreezer(db, { name: 'F1' })
    const dr = await createDrawer(db, { freezerId: fz.id, name: 'C1' })
    await createProduct(db, { ...empty, drawerId: dr.id, name: 'X' })
    expect(await deleteDrawer(db, dr.id)).toBe(true)
    expect((await getInventory(db)).products).toEqual([])
    expect(await deleteDrawer(db, dr.id)).toBe(false)
  })

  it('deleteCategory removes subcategories and links but keeps the product', async () => {
    const fz = await createFreezer(db, { name: 'F1' })
    const dr = await createDrawer(db, { freezerId: fz.id, name: 'C1' })
    const carnes = await createCategory(db, { name: 'Carnes', color: '#ff0000', parentId: null })
    const cerdo = await createCategory(db, { name: 'Cerdo', color: '#aa0000', parentId: carnes.id })
    const other = await createCategory(db, { name: 'Otro', color: '#00ff00', parentId: null })
    const p = await createProduct(db, { ...empty, drawerId: dr.id, name: 'Lomo', categoryIds: [carnes.id, cerdo.id, other.id] })
    await deleteCategory(db, carnes.id)
    const inv = await getInventory(db)
    expect(inv.categories.map(c => c.id)).toEqual([other.id])
    expect(inv.products).toEqual([{ ...p, categoryIds: [other.id] }])
  })

  it('reorder sets positions to the given order and scopes drawers', async () => {
    const f1 = await createFreezer(db, { name: 'F1' })
    const f2 = await createFreezer(db, { name: 'F2' })
    const [a, b, c] = [await createDrawer(db, { freezerId: f1.id, name: 'a' }), await createDrawer(db, { freezerId: f1.id, name: 'b' }), await createDrawer(db, { freezerId: f1.id, name: 'c' })]
    const foreign = await createDrawer(db, { freezerId: f2.id, name: 'z' })
    await reorder(db, 'drawers', [c.id, a.id, foreign.id, b.id], eq(drawers.freezerId, f1.id))
    const inv = await getInventory(db)
    expect(inv.drawers.filter(d => d.freezerId === f1.id).sort((x, y) => x.position - y.position).map(d => d.name)).toEqual(['c', 'a', 'b'])
    expect(inv.drawers.find(d => d.id === foreign.id)!.position).toBe(0)
    await reorder(db, 'freezers', [f2.id, f1.id])
    expect((await getInventory(db)).freezers.map(f => f.name)).toEqual(['F2', 'F1'])
  })
})
