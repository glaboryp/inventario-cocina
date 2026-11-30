import { productInput } from '../schemas'
import type { Category, Inventory, Unit } from '../types'
import { defaultExpiry } from './expiry'

export interface ProductForm {
  drawerId: string
  name: string
  quantity: number | null
  unit: Unit | null
  frozenAt: string | null
  expiresAt: string | null
  description: string | null
  categoryIds: string[]
  colorCategoryId: string | null
}

export function toggleCategory(ids: string[], id: string, categories: Category[]): string[] {
  const cat = categories.find(c => c.id === id)
  if (!cat) return ids
  if (ids.includes(id)) {
    const children = categories.filter(c => c.parentId === id).map(c => c.id)
    return ids.filter(i => i !== id && !children.includes(i))
  }
  return cat.parentId && !ids.includes(cat.parentId) ? [...ids, cat.parentId, id] : [...ids, id]
}

export function toggleColored(form: { categoryIds: string[]; colorCategoryId: string | null }, id: string, categories: Category[]) {
  const categoryIds = toggleCategory(form.categoryIds, id, categories)
  let color = form.colorCategoryId
  if (categoryIds.includes(id)) {
    const parentId = categories.find(c => c.id === id)?.parentId
    if (color === null || color === parentId) color = id
  }
  else if (color === null || !categoryIds.includes(color)) color = categoryIds[0] ?? null
  return { categoryIds, colorCategoryId: color }
}

export function nextExpiry(prevFrozenAt: string | null, expiresAt: string | null, frozenAt: string | null): string | null {
  const untouched = expiresAt === null || (prevFrozenAt !== null && expiresAt === defaultExpiry(prevFrozenAt))
  return untouched && frozenAt ? defaultExpiry(frozenAt) : expiresAt
}

export function parseQuantity(text: string, unit: Unit | null): number | null {
  const n = Number((unit === 'litros' ? text : text.replace(/\./g, '')).trim().replace(',', '.'))
  if (!text.trim() || Number.isNaN(n)) return null
  const clamped = Math.max(0, n)
  return unit === 'litros' ? Math.round(clamped * 100) / 100 : Math.round(clamped)
}

export function formatInput(quantity: number | null): string {
  return quantity === null ? '' : String(quantity).replace('.', ',')
}

export function apiErrorMessage(status: number | undefined, gone = 'Este producto ya no existe'): string {
  if (status === 401) return 'Tu sesión ha caducado. Vuelve a entrar.'
  if (status === 404) return gone
  return 'No se ha podido guardar. Revisa la conexión.'
}

export function validateForm(form: ProductForm): { data: ProductForm } | { error: string } {
  if (!form.name.trim()) return { error: 'Escribe un nombre.' }
  const parsed = productInput.safeParse({ ...form, name: form.name.trim() })
  if (parsed.success) return { data: parsed.data }
  const custom = parsed.error.issues.find(i => i.code === 'custom')
  return { error: custom?.message ?? 'Revisa los datos del producto.' }
}

export type NotFound =
  | { kind: 'productGone' }
  | { kind: 'drawerGone' }
  | { kind: 'stale'; categoryIds: string[] }

export function resolveNotFound(inv: Inventory | null | undefined, ctx: { productId: string | null; drawerId: string; categoryIds: string[] }): NotFound {
  if (!inv) return ctx.productId ? { kind: 'productGone' } : { kind: 'drawerGone' }
  if (ctx.productId && !inv.products.some(p => p.id === ctx.productId)) return { kind: 'productGone' }
  if (!inv.drawers.some(d => d.id === ctx.drawerId)) return { kind: 'drawerGone' }
  return { kind: 'stale', categoryIds: ctx.categoryIds.filter(id => inv.categories.some(c => c.id === id)) }
}

export const confirmDiscard = () => confirm('Hay cambios sin guardar. ¿Descartarlos?')
