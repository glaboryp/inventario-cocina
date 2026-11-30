import { describe, expect, it } from 'vitest'
import { apiErrorMessage, formatInput, nextExpiry, parseQuantity, resolveNotFound, toggleCategory, toggleColored, validateForm } from '../../shared/utils/editor'
import type { Category, Inventory } from '../../shared/types'

const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'
const C = '00000000-0000-4000-8000-00000000000c'
const cats: Category[] = [
  { id: A, name: 'Carnes', color: '#c43c35', parentId: null, position: 0 },
  { id: B, name: 'Aves', color: '#e05034', parentId: A, position: 1 },
  { id: C, name: 'Verdura', color: '#57a957', parentId: null, position: 2 },
]

describe('toggleCategory', () => {
  it('adds the parent when selecting a subcategory', () => {
    expect(toggleCategory([], B, cats)).toEqual([A, B])
    expect(toggleCategory([A], B, cats)).toEqual([A, B])
  })
  it('removes subcategories with their parent', () => {
    expect(toggleCategory([A, B, C], A, cats)).toEqual([C])
    expect(toggleCategory([A, B], B, cats)).toEqual([A])
  })
})

describe('toggleColored', () => {
  const D = '00000000-0000-4000-8000-00000000000d'
  const all = [...cats, { id: D, name: 'Fritos', color: '#aaaaaa', parentId: null, position: 3 }]
  const t = (categoryIds: string[], colorCategoryId: string | null, id: string) => toggleColored({ categoryIds, colorCategoryId }, id, all)
  it('defaults to the first marked', () => {
    expect(t([], null, C)).toEqual({ categoryIds: [C], colorCategoryId: C })
    expect(t([C], C, D)).toEqual({ categoryIds: [C, D], colorCategoryId: C })
  })
  it('refines to a subcategory of the main one', () => {
    expect(t([A], A, B)).toEqual({ categoryIds: [A, B], colorCategoryId: B })
    expect(t([], null, B)).toEqual({ categoryIds: [A, B], colorCategoryId: B })
  })
  it('moves to the first remaining when the main is unmarked', () => {
    expect(t([C, D], C, C)).toEqual({ categoryIds: [D], colorCategoryId: D })
    expect(t([C, D], D, D)).toEqual({ categoryIds: [C], colorCategoryId: C })
    expect(t([C], C, C)).toEqual({ categoryIds: [], colorCategoryId: null })
  })
  it('moves on when the parent of the main is unmarked', () => {
    expect(t([D, A, B], B, A)).toEqual({ categoryIds: [D], colorCategoryId: D })
  })
})

describe('nextExpiry', () => {
  it('recomputes while untouched', () => {
    expect(nextExpiry('2026-01-10', '2027-01-10', '2026-03-01')).toBe('2027-03-01')
    expect(nextExpiry(null, null, '2026-03-01')).toBe('2027-03-01')
  })
  it('keeps a hand-edited expiry', () => {
    expect(nextExpiry('2026-01-10', '2026-12-31', '2026-03-01')).toBe('2026-12-31')
  })
  it('keeps expiry when frozenAt is cleared', () => {
    expect(nextExpiry('2026-01-10', '2027-01-10', null)).toBe('2027-01-10')
  })
})

describe('parseQuantity', () => {
  it('parses comma decimals only for litros', () => {
    expect(parseQuantity('0,5', 'litros')).toBe(0.5)
    expect(parseQuantity('2,6', 'unidades')).toBe(3)
  })
  it('never goes negative and empty is null', () => {
    expect(parseQuantity('-3', 'unidades')).toBe(0)
    expect(parseQuantity(' ', 'g')).toBeNull()
    expect(parseQuantity('abc', 'g')).toBeNull()
  })
  it('strips thousands dots except for litros', () => {
    expect(parseQuantity('1.000', 'g')).toBe(1000)
    expect(parseQuantity('1.5', 'litros')).toBe(1.5)
  })
  it('formats with comma', () => {
    expect(formatInput(1.5)).toBe('1,5')
    expect(formatInput(null)).toBe('')
  })
})

describe('apiErrorMessage', () => {
  it('maps statuses', () => {
    expect(apiErrorMessage(401)).toBe('Tu sesión ha caducado. Vuelve a entrar.')
    expect(apiErrorMessage(404)).toBe('Este producto ya no existe')
    expect(apiErrorMessage(500)).toBe('No se ha podido guardar. Revisa la conexión.')
    expect(apiErrorMessage(undefined)).toBe('No se ha podido guardar. Revisa la conexión.')
  })
})

describe('validateForm', () => {
  const base = { drawerId: A, name: ' Pan ', quantity: 2, unit: 'unidades' as const, frozenAt: null, expiresAt: null, description: null, categoryIds: [], colorCategoryId: null }
  it('trims and accepts', () => {
    expect(validateForm(base)).toEqual({ data: { ...base, name: 'Pan' } })
  })
  it('rejects empty name and quantity without unit', () => {
    expect(validateForm({ ...base, name: ' ' })).toEqual({ error: 'Escribe un nombre.' })
    expect('error' in validateForm({ ...base, unit: null })).toBe(true)
  })
})

describe('validateForm messages', () => {
  it('uses a Spanish fallback for schema issues', () => {
    const r = validateForm({ drawerId: 'x', name: 'Pan', quantity: 1, unit: 'unidades', frozenAt: null, expiresAt: null, description: null, categoryIds: [], colorCategoryId: null })
    expect(r).toEqual({ error: 'Revisa los datos del producto.' })
  })
})

describe('resolveNotFound', () => {
  const inv = (over: Partial<Inventory>): Inventory => ({
    freezers: [], drawers: [{ id: 'd1', freezerId: 'f', name: 'D', position: 0 }], categories: [cats[0]!],
    products: [{ id: 'p1', drawerId: 'd1', name: 'P', quantity: 1, unit: 'unidades', frozenAt: null, expiresAt: null, description: null, categoryIds: [], colorCategoryId: null }], ...over,
  })
  it('product really gone', () => {
    expect(resolveNotFound(inv({ products: [] }), { productId: 'p1', drawerId: 'd1', categoryIds: [], colorCategoryId: null })).toEqual({ kind: 'productGone' })
  })
  it('editing with a deleted category keeps the product and prunes categories', () => {
    expect(resolveNotFound(inv({}), { productId: 'p1', drawerId: 'd1', categoryIds: [A, B] })).toEqual({ kind: 'stale', categoryIds: [A] })
  })
  it('creating or copying into a deleted drawer', () => {
    expect(resolveNotFound(inv({ drawers: [] }), { productId: null, drawerId: 'd1', categoryIds: [], colorCategoryId: null })).toEqual({ kind: 'drawerGone' })
    expect(resolveNotFound(inv({ drawers: [] }), { productId: 'p1', drawerId: 'd1', categoryIds: [], colorCategoryId: null })).toEqual({ kind: 'drawerGone' })
  })
})
