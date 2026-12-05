import { describe, it, expect } from 'vitest'
import { productInput, productPatch, categoryInput, bulkInput } from '../../shared/schemas'

const base = {
  drawerId: '8f14e45f-ceea-467f-a0e6-1e4c5a7b3c11', name: 'Pollo', quantity: null, unit: null,
  frozenAt: null, expiresAt: null, description: null, categoryIds: [], colorCategoryId: null,
}

const X = '8f14e45f-ceea-467f-a0e6-1e4c5a7b3c22'
const Y = '8f14e45f-ceea-467f-a0e6-1e4c5a7b3c33'

describe('colorCategoryId', () => {
  it('must be one of categoryIds', () => {
    expect(productInput.safeParse({ ...base, categoryIds: [X], colorCategoryId: Y }).success).toBe(false)
    expect(productInput.safeParse({ ...base, categoryIds: [X], colorCategoryId: X }).success).toBe(true)
    expect(productPatch.safeParse({ categoryIds: [X], colorCategoryId: Y }).success).toBe(false)
    expect(productPatch.safeParse({ colorCategoryId: Y }).success).toBe(true)
  })
})

describe('productInput', () => {
  it('rejects quantity without unit', () => {
    expect(productInput.safeParse({ ...base, quantity: 2, unit: null }).success).toBe(false)
  })
  it('rejects decimal quantity unless litros', () => {
    expect(productInput.safeParse({ ...base, quantity: 2.5, unit: 'unidades' }).success).toBe(false)
    expect(productInput.safeParse({ ...base, quantity: 2.5, unit: 'litros' }).success).toBe(true)
  })
  it('rejects impossible calendar dates', () => {
    expect(productInput.safeParse({ ...base, frozenAt: '2026-13-45' }).success).toBe(false)
    expect(productInput.safeParse({ ...base, expiresAt: '2027-02-30' }).success).toBe(false)
    expect(productInput.safeParse({ ...base, frozenAt: '2026-11-30' }).success).toBe(true)
  })
  it('rejects blank names', () => {
    expect(productInput.safeParse({ ...base, name: '   ' }).success).toBe(false)
  })
})

describe('productPatch', () => {
  it('applies refinements only when both fields are present', () => {
    expect(productPatch.safeParse({ quantity: 2.5 }).success).toBe(true)
    expect(productPatch.safeParse({ quantity: 2.5, unit: 'g' }).success).toBe(false)
    expect(productPatch.safeParse({ quantity: 2, unit: null }).success).toBe(false)
  })
})

describe('categoryInput', () => {
  it('rejects non-hex colors', () => {
    expect(categoryInput.safeParse({ name: 'Carnes', color: 'red', parentId: null }).success).toBe(false)
    expect(categoryInput.safeParse({ name: 'Carnes', color: '#FFaa00', parentId: null }).success).toBe(true)
  })
})

describe('bulkInput', () => {
  it('accepts each action with valid ids', () => {
    expect(bulkInput.safeParse({ action: 'delete', ids: [X, Y] }).success).toBe(true)
    expect(bulkInput.safeParse({ action: 'move', ids: [X], drawerId: base.drawerId }).success).toBe(true)
    expect(bulkInput.safeParse({ action: 'copy', ids: [X] }).success).toBe(true)
  })
  it('rejects bad payloads', () => {
    expect(bulkInput.safeParse({ action: 'move', ids: [X] }).success).toBe(false)
    expect(bulkInput.safeParse({ action: 'copy', ids: [] }).success).toBe(false)
    expect(bulkInput.safeParse({ action: 'copy', ids: [X, X] }).success).toBe(false)
    expect(bulkInput.safeParse({ action: 'delete', ids: Array.from({ length: 201 }, () => crypto.randomUUID()) }).success).toBe(false)
    expect(bulkInput.safeParse({ action: 'rename', ids: [X] }).success).toBe(false)
  })
})
