import type { Unit } from '../types'

const fmt = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2 })

export function formatQuantity(quantity: number | null, unit: Unit | null, short = false): string {
  if (quantity === null || unit === null) return ''
  switch (unit) {
    case 'unidades': return `${fmt(quantity)} ${short ? 'ud.' : quantity === 1 ? 'unidad' : 'unidades'}`
    case 'porciones': return `${fmt(quantity)} ${short ? 'porc.' : quantity === 1 ? 'porción' : 'porciones'}`
    case 'g': return quantity >= 1000 ? `${fmt(quantity / 1000)} kg` : `${fmt(quantity)} g`
    case 'litros': return `${fmt(quantity)} L`
  }
}

export function stepsFor(unit: Unit): number[] {
  if (unit === 'g') return [-100, -10, 10, 100]
  if (unit === 'litros') return [-1, -0.5, 0.5, 1]
  return [-10, -1, 1, 10]
}

export function applyStep(quantity: number | null, step: number): number {
  return Math.max(0, Math.round(((quantity ?? 0) + step) * 100) / 100)
}
