import type { Drawer, Freezer, Inventory, Product } from '../types'
import { expiryStatus } from './expiry'

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function searchProducts(inv: Inventory, query: string): Product[] {
  const q = fold(query.trim())
  if (!q) return []
  return inv.products.filter(p => fold(p.name).includes(q))
}

export function expiringProducts(inv: Inventory, today: string): Product[] {
  return inv.products
    .filter(p => {
      const s = expiryStatus(p.expiresAt, today)
      return s === 'expired' || s === 'soon'
    })
    .sort((a, b) => a.expiresAt!.localeCompare(b.expiresAt!))
}

export function locationOf(inv: Inventory, product: Product): { freezer: Freezer; drawer: Drawer } {
  const drawer = inv.drawers.find(d => d.id === product.drawerId)!
  const freezer = inv.freezers.find(f => f.id === drawer.freezerId)!
  return { freezer, drawer }
}

export function placeLabel(inv: Inventory, product: Product): string {
  const { freezer, drawer } = locationOf(inv, product)
  return `${freezer.name} / ${drawer.name}`
}
