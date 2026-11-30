import type { Inventory } from '~~/shared/types'

export function useInventory() {
  const { data: inventory, refresh: fetchInventory } = useFetch<Inventory>('/api/inventory', { key: 'inventory' })
  const refresh = async () => { await fetchInventory() }
  return { inventory, refresh }
}
