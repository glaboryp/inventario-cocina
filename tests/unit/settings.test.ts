import { describe, expect, it } from 'vitest'
import { categoryConfirm, categoryUsage, drawerConfirm, freezerConfirm, freezerDeletion, moved, ordered } from '../../shared/utils/settings'
import type { Inventory, Product } from '../../shared/types'

const p = (id: string, drawerId: string, categoryIds: string[]): Product => ({
  id, drawerId, name: id, quantity: null, unit: null, frozenAt: null, expiresAt: null, description: null, categoryIds, colorCategoryId: null,
})

const inv: Inventory = {
  freezers: [{ id: 'f1', name: 'Office', position: 0 }, { id: 'f2', name: 'Vacío', position: 1 }],
  drawers: [
    { id: 'd1', freezerId: 'f1', name: 'Uno', position: 0 },
    { id: 'd2', freezerId: 'f1', name: 'Dos', position: 1 },
    { id: 'd3', freezerId: 'f2', name: 'Tres', position: 0 },
  ],
  categories: [
    { id: 'c1', name: 'Carne', color: '#aa0000', parentId: null, position: 0 },
    { id: 'c2', name: 'Pollo', color: '#bb0000', parentId: 'c1', position: 0 },
    { id: 'c3', name: 'Pescado', color: '#0000aa', parentId: null, position: 1 },
  ],
  products: [p('a', 'd1', ['c1', 'c2']), p('b', 'd1', ['c2']), p('c', 'd2', ['c3']), p('d', 'd3', [])],
}

describe('settings counts', () => {
  it('counts drawers and products of a freezer', () => {
    expect(freezerDeletion(inv, 'f1')).toEqual({ drawers: 2, products: 3 })
    expect(freezerDeletion(inv, 'nope')).toEqual({ drawers: 0, products: 0 })
  })
  it('counts products using a category or its subcategories once', () => {
    expect(categoryUsage(inv, 'c1')).toBe(2)
    expect(categoryUsage(inv, 'c2')).toBe(2)
    expect(categoryUsage(inv, 'c3')).toBe(1)
  })
  it('writes the confirmation texts', () => {
    expect(freezerConfirm(inv, inv.freezers[0]!)).toContain('Se eliminarán 2 cajones y 3 productos')
    expect(freezerConfirm(inv, inv.freezers[1]!)).toContain('Se eliminarán 1 cajón y 1 producto')
    expect(drawerConfirm(inv, inv.drawers[0]!)).toContain('Se eliminarán 2 productos')
    expect(drawerConfirm(inv, { id: 'x', name: 'Z' })).toBe('¿Eliminar "Z"?')
    expect(categoryConfirm(inv, inv.categories[0]!)).toContain('2 productos la usan; se quitará de ellos (y sus subcategorías)')
    expect(categoryConfirm(inv, inv.categories[0]!)).toContain('1 subcategoría')
  })
})

describe('moved', () => {
  it('swaps with the neighbour', () => {
    expect(moved(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(moved(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b'])
  })
  it('returns null at the edges or for unknown ids', () => {
    expect(moved(['a', 'b'], 'a', -1)).toBeNull()
    expect(moved(['a', 'b'], 'b', 1)).toBeNull()
    expect(moved(['a'], 'z', 1)).toBeNull()
  })
})

describe('ordered', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  it('sorts by the given ids', () => {
    expect(ordered(items, ['c', 'a', 'b']).map(i => i.id)).toEqual(['c', 'a', 'b'])
  })
  it('keeps the original order without ids', () => {
    expect(ordered(items)).toBe(items)
  })
})
