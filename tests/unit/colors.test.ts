import { describe, expect, it } from 'vitest'
import { displayCategory, dotCategories, flattenCategories, textColorFor } from '../../shared/utils/colors'
import type { Category } from '../../shared/types'

const c = (id: string, name: string, position: number, parentId: string | null = null): Category =>
  ({ id, name, color: '#ffffff', parentId, position })
const fritos = c('fritos', 'Fritos', 0)
const verdura = c('verdura', 'Verdura', 1)
const carnes = c('carnes', 'Carnes', 2)
const cerdo = c('cerdo', 'Cerdo', 0, 'carnes')
const aves = c('aves', 'Aves', 1, 'carnes')
const masas = c('masas', 'Masas', 3)
const otro = c('otro', 'Otro', 4)
const cats = [otro, aves, masas, cerdo, carnes, verdura, fritos]

const p = (categoryIds: string[], colorCategoryId: string | null = null) => ({ categoryIds, colorCategoryId })

describe('colors', () => {
  it('display category', () => {
    expect(displayCategory(p(['fritos', 'verdura']), cats)?.name).toBe('Verdura')
    expect(displayCategory(p(['fritos', 'carnes', 'aves']), cats)?.name).toBe('Aves')
    expect(displayCategory(p(['fritos', 'masas']), cats)?.name).toBe('Masas')
    expect(displayCategory(p([]), cats)).toBe(null)
  })
  it('honours colorCategoryId only when the product has it', () => {
    expect(displayCategory(p(['fritos', 'carnes', 'aves'], 'fritos'), cats)?.name).toBe('Fritos')
    expect(displayCategory(p(['fritos', 'carnes', 'aves'], 'masas'), cats)?.name).toBe('Aves')
  })
  it('dots skip the main colour and parents of other categories', () => {
    const names = (x: ReturnType<typeof p>) => dotCategories(x, cats).map(d => d.name)
    expect(names(p(['carnes', 'cerdo']))).toEqual([])
    expect(names(p(['carnes', 'cerdo', 'fritos']))).toEqual(['Fritos'])
    expect(names(p(['carnes', 'cerdo', 'fritos'], 'fritos'))).toEqual(['Cerdo'])
  })
  it('flattens', () => {
    expect(flattenCategories(cats).map(x => x.name)).toEqual(['Fritos', 'Verdura', 'Carnes', 'Cerdo', 'Aves', 'Masas', 'Otro'])
  })
  it('text color', () => {
    expect(textColorFor('#ffb5ff')).toBe('#000000')
    expect(textColorFor('#ffffff')).toBe('#000000')
    expect(textColorFor('#0000ff')).toBe('#ffffff')
    expect(textColorFor('#a12a2a')).toBe('#ffffff')
  })
})
