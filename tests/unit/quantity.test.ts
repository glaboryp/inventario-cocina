import { describe, expect, it } from 'vitest'
import { applyStep, formatQuantity, stepsFor } from '../../shared/utils/quantity'

describe('quantity', () => {
  it('formats', () => {
    expect(formatQuantity(2, 'unidades')).toBe('2 unidades')
    expect(formatQuantity(1, 'unidades')).toBe('1 unidad')
    expect(formatQuantity(1, 'porciones')).toBe('1 porción')
    expect(formatQuantity(20, 'porciones')).toBe('20 porciones')
    expect(formatQuantity(500, 'g')).toBe('500 g')
    expect(formatQuantity(999, 'g')).toBe('999 g')
    expect(formatQuantity(1000, 'g')).toBe('1 kg')
    expect(formatQuantity(2200, 'g')).toBe('2,2 kg')
    expect(formatQuantity(2.5, 'litros')).toBe('2,5 L')
    expect(formatQuantity(null, null)).toBe('')
    expect(formatQuantity(1, 'unidades', true)).toBe('1 ud.')
    expect(formatQuantity(20, 'porciones', true)).toBe('20 porc.')
    expect(formatQuantity(2200, 'g', true)).toBe('2,2 kg')
  })
  it('steps', () => {
    expect(stepsFor('unidades')).toEqual([-10, -1, 1, 10])
    expect(stepsFor('porciones')).toEqual([-10, -1, 1, 10])
    expect(stepsFor('g')).toEqual([-100, -10, 10, 100])
    expect(stepsFor('litros')).toEqual([-1, -0.5, 0.5, 1])
  })
  it('applies steps', () => {
    expect(applyStep(1, -10)).toBe(0)
    expect(applyStep(null, 1)).toBe(1)
    expect(applyStep(0.1, 0.2)).toBe(0.3)
  })
})
