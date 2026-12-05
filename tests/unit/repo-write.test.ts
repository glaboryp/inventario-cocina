import { describe, it, expect, beforeEach } from 'vitest'
import { eq } from 'drizzle-orm'
import { createTestDb } from '../helpers/db'
import { getInventory } from '../../server/repo/inventory'
import { createFreezer } from '../../server/repo/freezers'
import { createDrawer, deleteDrawer } from '../../server/repo/drawers'
import { createCategory, updateCategory, deleteCategory, InvalidParent } from '../../server/repo/categories'
import { createProduct, updateProduct, deleteProducts, moveProducts, copyProducts } from '../../server/repo/products'
import { isForeignKeyViolation } from '../../server/utils/route'
import { reorder } from '../../server/repo/order'
import { drawers } from '../../server/db/schema'
import type { Db } from '../../server/utils/db'

const empty = { quantity: null, unit: null, frozenAt: null, expiresAt: null, description: null, categoryIds: [], colorCategoryId: null }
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

  it('stores colorCategoryId and clears it when categories change', async () => {
    const fz = await createFreezer(db, { name: 'F1' })
    const dr = await createDrawer(db, { freezerId: fz.id, name: 'C1' })
    const a = await createCategory(db, { name: 'Carnes', color: '#ff0000', parentId: null })
    const b = await createCategory(db, { name: 'Fritos', color: '#aa0000', parentId: null })
    const p = await createProduct(db, { ...empty, drawerId: dr.id, name: 'Lomo', categoryIds: [a.id, b.id], colorCategoryId: b.id })
    expect((await getInventory(db)).products[0]!.colorCategoryId).toBe(b.id)
    expect((await updateProduct(db, p.id, { categoryIds: [a.id, b.id] }))!.colorCategoryId).toBe(b.id)
    expect((await updateProduct(db, p.id, { categoryIds: [a.id] }))!.colorCategoryId).toBeNull()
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
    const p = await createProduct(db, { ...empty, drawerId: dr.id, name: 'Lomo', categoryIds: [carnes.id, cerdo.id, other.id], colorCategoryId: cerdo.id })
    await deleteCategory(db, carnes.id)
    const inv = await getInventory(db)
    expect(inv.categories.map(c => c.id)).toEqual([other.id])
    expect(inv.products).toEqual([{ ...p, categoryIds: [other.id], colorCategoryId: null }])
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

  it('maps a foreign key violation when the target drawer no longer exists', async () => {
    const fz = await createFreezer(db, { name: 'F1' })
    const dr = await createDrawer(db, { freezerId: fz.id, name: 'C1' })
    await deleteDrawer(db, dr.id)
    const err = await createProduct(db, { ...empty, drawerId: dr.id, name: 'X' }).catch(e => e)
    expect(isForeignKeyViolation(err)).toBe(true)
    expect(isForeignKeyViolation(new Error('other'))).toBe(false)
  })

  it('keeps categories at two levels', async () => {
    const root = await createCategory(db, { name: 'R', color: '#000000', parentId: null })
    const other = await createCategory(db, { name: 'O', color: '#000000', parentId: null })
    const child = await createCategory(db, { name: 'C', color: '#000000', parentId: root.id })
    const missing = '00000000-0000-4000-8000-000000000000'
    await expect(createCategory(db, { name: 'G', color: '#000000', parentId: child.id })).rejects.toBeInstanceOf(InvalidParent)
    await expect(createCategory(db, { name: 'G', color: '#000000', parentId: missing })).rejects.toBeInstanceOf(InvalidParent)
    await expect(updateCategory(db, root.id, { name: 'R', color: '#000000', parentId: root.id })).rejects.toBeInstanceOf(InvalidParent)
    await expect(updateCategory(db, root.id, { name: 'R', color: '#000000', parentId: other.id })).rejects.toBeInstanceOf(InvalidParent)
    await expect(updateCategory(db, other.id, { name: 'O', color: '#000000', parentId: child.id })).rejects.toBeInstanceOf(InvalidParent)
    expect(await updateCategory(db, child.id, { name: 'C', color: '#000000', parentId: other.id })).toMatchObject({ parentId: other.id })
    expect(await updateCategory(db, child.id, { name: 'C', color: '#000000', parentId: null })).toMatchObject({ parentId: null })
  })

  it('deleteProducts deletes all given ids; unknown id → false and nothing deleted', async () => {
    const fz = await createFreezer(db, { name: 'F1' })
    const dr = await createDrawer(db, { freezerId: fz.id, name: 'C1' })
    const [a, b, c] = await Promise.all(['A', 'B', 'C'].map(name => createProduct(db, { ...empty, drawerId: dr.id, name })))
    expect(await deleteProducts(db, [a!.id, b!.id])).toBe(true)
    expect((await getInventory(db)).products.map(p => p.id)).toEqual([c!.id])
    expect(await deleteProducts(db, [c!.id, crypto.randomUUID()])).toBe(false)
    expect((await getInventory(db)).products.map(p => p.id)).toEqual([c!.id])
  })

  it('moveProducts moves all; unknown id or drawer leaves everything in place', async () => {
    const fz = await createFreezer(db, { name: 'F1' })
    const d1 = await createDrawer(db, { freezerId: fz.id, name: 'C1' })
    const d2 = await createDrawer(db, { freezerId: fz.id, name: 'C2' })
    const a = await createProduct(db, { ...empty, drawerId: d1.id, name: 'A' })
    const b = await createProduct(db, { ...empty, drawerId: d1.id, name: 'B' })
    expect(await moveProducts(db, [a.id, b.id], d2.id)).toBe(true)
    expect((await getInventory(db)).products.map(p => p.drawerId)).toEqual([d2.id, d2.id])
    expect(await moveProducts(db, [a.id, crypto.randomUUID()], d1.id)).toBe(false)
    const err = await moveProducts(db, [a.id], crypto.randomUUID()).catch(e => e)
    expect(isForeignKeyViolation(err)).toBe(true)
    expect((await getInventory(db)).products.map(p => p.drawerId)).toEqual([d2.id, d2.id])
  })

  it('copyProducts duplicates fields and categories; unknown id → false and no copies', async () => {
    const fz = await createFreezer(db, { name: 'F1' })
    const dr = await createDrawer(db, { freezerId: fz.id, name: 'C1' })
    const x = await createCategory(db, { name: 'X', color: '#111111', parentId: null })
    const y = await createCategory(db, { name: 'Y', color: '#222222', parentId: null })
    const p = await createProduct(db, { drawerId: dr.id, name: 'Lomo', quantity: 2, unit: 'unidades', frozenAt: '2026-11-01', expiresAt: '2027-05-01', description: 'Del mercado', categoryIds: [x.id, y.id], colorCategoryId: y.id })
    expect(await copyProducts(db, [p.id])).toBe(true)
    const all = (await getInventory(db)).products
    expect(all).toHaveLength(2)
    const copy = all.find(q => q.id !== p.id)!
    const { id: _a, categoryIds: pc, ...pf } = p
    const { id: _b, categoryIds: cc, ...cf } = copy
    expect(cf).toEqual(pf)
    expect([...cc].sort()).toEqual([...pc].sort())
    expect(await copyProducts(db, [p.id, crypto.randomUUID()])).toBe(false)
    expect((await getInventory(db)).products).toHaveLength(2)
  })
})
