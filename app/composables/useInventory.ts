import type { Inventory } from '~~/shared/types'

export function useInventory() {
  const { data: inventory, refresh: fetchInventory } = useFetch<Inventory>('/api/inventory', { key: 'inventory' })
  const refresh = async () => { await fetchInventory() }

  if (import.meta.client) {
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    onMounted(() => document.addEventListener('visibilitychange', onVisible))
    onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisible))
  }

  return { inventory, refresh }
}
