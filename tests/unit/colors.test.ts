import { describe, expect, it } from 'vitest'
import { displayCategory, flattenCategories, textColorFor } from '../../shared/utils/colors'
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

describe('colors', () => {
  it('display category', () => {
    expect(displayCategory(['fritos', 'verdura'], cats)?.name).toBe('Verdura')
    expect(displayCategory(['fritos', 'carnes', 'aves'], cats)?.name).toBe('Aves')
    expect(displayCategory(['fritos', 'masas'], cats)?.name).toBe('Masas')
    expect(displayCategory([], cats)).toBe(null)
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
