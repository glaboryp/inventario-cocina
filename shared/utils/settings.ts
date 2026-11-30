import type { Inventory } from '../types'

export function freezerDeletion(inv: Inventory, freezerId: string): { drawers: number; products: number } {
  const ids = new Set(inv.drawers.filter(d => d.freezerId === freezerId).map(d => d.id))
  return { drawers: ids.size, products: inv.products.filter(p => ids.has(p.drawerId)).length }
}

export function drawerProductCount(inv: Inventory, drawerId: string): number {
  return inv.products.filter(p => p.drawerId === drawerId).length
}

export function categoryUsage(inv: Inventory, categoryId: string): number {
  const ids = new Set([categoryId, ...inv.categories.filter(c => c.parentId === categoryId).map(c => c.id)])
  return inv.products.filter(p => p.categoryIds.some(id => ids.has(id))).length
}

export function pluralize(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

export function freezerConfirm(inv: Inventory, freezer: { id: string; name: string }): string {
  const { drawers, products } = freezerDeletion(inv, freezer.id)
  return `¿Eliminar "${freezer.name}"? Se eliminarán ${pluralize(drawers, 'cajón', 'cajones')} y ${pluralize(products, 'producto', 'productos')}.`
}

export function drawerConfirm(inv: Inventory, drawer: { id: string; name: string }): string {
  const n = drawerProductCount(inv, drawer.id)
  return n ? `¿Eliminar "${drawer.name}"? Se eliminarán ${pluralize(n, 'producto', 'productos')}.` : `¿Eliminar "${drawer.name}"?`
}

export function categoryConfirm(inv: Inventory, category: { id: string; name: string }): string {
  const n = categoryUsage(inv, category.id)
  const subs = inv.categories.filter(c => c.parentId === category.id).length
  const tail = subs ? ` También se eliminarán ${pluralize(subs, 'subcategoría', 'subcategorías')}.` : ''
  return n
    ? `¿Eliminar "${category.name}"? ${pluralize(n, 'producto la usa', 'productos la usan')}; se quitará de ellos (y sus subcategorías).${tail}`
    : `¿Eliminar "${category.name}"?${tail}`
}

export function moved(ids: string[], id: string, dir: -1 | 1): string[] | null {
  const i = ids.indexOf(id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= ids.length) return null
  const next = [...ids]
  ;[next[i], next[j]] = [next[j]!, next[i]!]
  return next
}

export function ordered<T extends { id: string }>(items: T[], ids?: string[]): T[] {
  if (!ids) return items
  const rank = (id: string) => ids.indexOf(id)
  return [...items].sort((a, b) => rank(a.id) - rank(b.id))
}
