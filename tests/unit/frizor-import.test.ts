import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mapFrizorExport } from '../../server/import/frizor'

const json = JSON.parse(readFileSync(new URL('../fixtures/frizor-mini.json', import.meta.url), 'utf8'))
const plan = mapFrizorExport(json, { merge: [{ name: 'Cocina', from: ['Congelador Cocina', 'COCINA'] }] })
const product = (name: string) => plan.products.find(p => p.name === name)!
const drawersOf = (freezer: string) => {
  const f = plan.freezers.find(x => x.name === freezer)!
  return plan.drawers.filter(d => d.freezerId === f.id).sort((a, b) => a.position - b.position)
}

describe('mapFrizorExport', () => {
  it('merges freezers and keeps order', () => {
    expect(plan.freezers.map(f => f.name)).toEqual(['Cocina', 'OFFICE'])
    expect(plan.freezers.map(f => f.position)).toEqual([0, 1])
  })
  it('merges drawers, decodes entities and omits empty numbered drawers', () => {
    expect(drawersOf('Cocina').map(d => d.name)).toEqual(['#1 Verdura', 'Repostería', '#1 A GRANEL'])
    expect(drawersOf('Cocina').map(d => d.position)).toEqual([0, 1, 2])
    expect(drawersOf('OFFICE').map(d => d.name)).toEqual(['CAFÉ'])
  })
  it('maps categories', () => {
    const carnes = plan.categories.find(c => c.name === 'Carnes')!
    const aves = plan.categories.find(c => c.name === 'Aves')!
    expect(aves.parentId).toBe(carnes.id)
    expect(aves.color).toBe('#e05034')
    expect(plan.categories.map(c => c.name)).toEqual(['Fritos', 'Verdura', 'Carnes', 'Aves'])
    expect(aves.position).toBe(0)
  })
  it('maps quantities, as numbers', () => {
    expect([product('Pimiento rojo').quantity, product('Pimiento rojo').unit]).toEqual([2, 'unidades'])
    expect([product('Bonito').quantity, product('Bonito').unit]).toEqual([2200, 'g'])
    expect([product('Croquetas').quantity, product('Croquetas').unit]).toEqual([20, 'porciones'])
    expect([product('Espinaca').quantity, product('Espinaca').unit]).toEqual([null, null])
    expect(product('Fingers de pollo').quantity).toBe(3)
  })
  it('maps dates, descriptions and categories', () => {
    expect(product('Espinaca').frozenAt).toBe('2026-03-12')
    expect(product('Espinaca').expiresAt).toBe('2027-03-12')
    expect(product('Sin nada')).toMatchObject({ frozenAt: null, expiresAt: null, categoryIds: [], description: null })
    expect(product('Bonito').description).toBe('Lomos')
    expect(product('Fingers de pollo').categoryIds).toHaveLength(3)
  })
  it('resolves foreign keys', () => {
    const ids = new Set(plan.drawers.map(d => d.id))
    expect(plan.products.every(p => ids.has(p.drawerId))).toBe(true)
    expect(plan.products).toHaveLength(7)
  })
})
