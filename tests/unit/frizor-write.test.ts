import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createTestDb } from '../helpers/db'
import { getInventory } from '../../server/repo/inventory'
import { mapFrizorExport } from '../../server/import/frizor'
import { categories } from '../../server/db/schema'
import { writeImport } from '../../server/import/write'

const json = JSON.parse(readFileSync(new URL('../fixtures/frizor-mini.json', import.meta.url), 'utf8'))
const merge = [{ name: 'Cocina', from: ['Congelador Cocina', 'COCINA'] }]

describe('writeImport', () => {
  it('writes the plan and refuses a non-empty database', async () => {
    const db = await createTestDb()
    const plan = mapFrizorExport(json, { merge })
    await writeImport(db, plan)
    const inv = await getInventory(db)
    expect(inv.freezers).toHaveLength(plan.freezers.length)
    expect(inv.drawers).toHaveLength(plan.drawers.length)
    expect(inv.categories).toHaveLength(plan.categories.length)
    expect(inv.products).toHaveLength(plan.products.length)
    const links = (ps: { categoryIds: string[] }[]) => ps.reduce((n, p) => n + p.categoryIds.length, 0)
    expect(links(inv.products)).toBe(links(plan.products))
    await expect(writeImport(db, plan)).rejects.toThrow('La base de datos no está vacía')
  })
})

describe('writeImport guard', () => {
  it('refuses when categories exist without freezers', async () => {
    const db = await createTestDb()
    await db.insert(categories).values({ name: 'Verdura', color: '#00ff00' })
    await expect(writeImport(db, mapFrizorExport(json, { merge }))).rejects.toThrow('La base de datos no está vacía')
  })
})

describe('mapFrizorExport merge', () => {
  it('throws when a merge source matches no freezer', () => {
    expect(() => mapFrizorExport(json, { merge: [{ name: 'X', from: ['Nope'] }] })).toThrow('Congelador no encontrado: Nope')
  })
})
