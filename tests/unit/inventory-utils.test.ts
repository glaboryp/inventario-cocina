import { describe, expect, it } from 'vitest'
import { expiringProducts, locationOf, placeLabel, searchProducts } from '../../shared/utils/inventory'
import type { Inventory, Product } from '../../shared/types'

const p = (id: string, name: string, expiresAt: string | null, drawerId = 'd1'): Product => ({
  id, drawerId, name, quantity: null, unit: null, frozenAt: null, expiresAt, description: null, categoryIds: [], colorCategoryId: null,
})

const inv: Inventory = {
  freezers: [{ id: 'f1', name: 'OFFICE', position: 0 }],
  drawers: [{ id: 'd1', freezerId: 'f1', name: 'Postres', position: 0 }],
  categories: [],
  products: [
    p('1', 'Calabacín a dados', null),
    p('2', 'Bechamel', '2027-06-01'),
    p('3', 'Bechamel de carbonara', '2026-12-15'),
    p('4', 'Helado', '2026-10-07'),
    p('5', 'Coca', '2026-11-30'),
  ],
}

describe('searchProducts', () => {
  it('ignores case and accents', () => {
    expect(searchProducts(inv, 'calabacin').map(x => x.id)).toEqual(['1'])
    expect(searchProducts(inv, 'BECHAMEL').map(x => x.id)).toEqual(['2', '3'])
  })
  it('returns nothing for an empty query', () => {
    expect(searchProducts(inv, '')).toEqual([])
    expect(searchProducts(inv, '   ')).toEqual([])
  })
})

describe('expiringProducts', () => {
  it('returns expired and soon products by ascending date, excluding ok and undated', () => {
    expect(expiringProducts(inv, '2026-11-30').map(x => x.id)).toEqual(['4', '5', '3'])
  })
})

describe('locationOf', () => {
  it('returns the drawer and its freezer', () => {
    const loc = locationOf(inv, inv.products[0]!)
    expect(loc.freezer.name).toBe('OFFICE')
    expect(loc.drawer.name).toBe('Postres')
  })
})

describe('placeLabel', () => {
  it('joins freezer and drawer names', () => {
    expect(placeLabel(inv, inv.products[0]!)).toBe('OFFICE / Postres')
  })
})
