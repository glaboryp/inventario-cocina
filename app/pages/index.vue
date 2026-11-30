<script setup lang="ts">
import type { Product } from '~~/shared/types'

const { inventory } = useInventory()
const today = useToday()
const route = useRoute()
const { loggedIn } = useUserSession()

const freezerId = computed(() => {
  const inv = inventory.value
  const q = route.query.c
  return inv?.freezers.find(f => f.id === q)?.id ?? inv?.freezers[0]?.id ?? ''
})
const freezer = computed(() => inventory.value?.freezers.find(f => f.id === freezerId.value))
const categoryId = ref<string | null>(null)
const selected = ref<Product | null>(null)

const drawerIds = computed(() => new Set(inventory.value?.drawers.filter(d => d.freezerId === freezerId.value).map(d => d.id)))
const expiredByFreezer = computed(() => {
  const inv = inventory.value
  const out: Record<string, number> = {}
  if (!inv || !today.value) return out
  for (const p of inv.products) {
    if (expiryStatus(p.expiresAt, today.value) !== 'expired') continue
    const f = locationOf(inv, p).freezer.id
    out[f] = (out[f] ?? 0) + 1
  }
  return out
})

const matching = computed(() => {
  const inv = inventory.value
  if (!inv || !categoryId.value) return null
  const ids = new Set([categoryId.value, ...inv.categories.filter(c => c.parentId === categoryId.value).map(c => c.id)])
  return (p: Product) => p.categoryIds.some(id => ids.has(id))
})
const cards = computed(() => {
  const inv = inventory.value
  if (!inv) return []
  return inv.drawers
    .filter(d => d.freezerId === freezerId.value)
    .sort((a, b) => a.position - b.position)
    .map((drawer) => {
      const all = inv.products.filter(p => p.drawerId === drawer.id)
      return { drawer, total: all.length, products: matching.value ? all.filter(matching.value) : all }
    })
    .filter(c => !matching.value || c.products.length)
})
const categoryName = computed(() => inventory.value?.categories.find(c => c.id === categoryId.value)?.name)
const location = computed(() => {
  const inv = inventory.value
  if (!inv || !selected.value) return ''
  const { freezer, drawer } = locationOf(inv, selected.value)
  return `${freezer.name} / ${drawer.name}`
})

function selectFreezer(id: string) {
  navigateTo({ query: { c: id } }, { replace: true })
}
function openProduct(p: Product) {
  // Task 11: when loggedIn, open the editor here instead of the read-only detail
  selected.value = p
}
</script>

<template>
  <div v-if="inventory && freezer">
    <FreezerTabs :freezers="inventory.freezers" :selected="freezerId" :expired="expiredByFreezer" @select="selectFreezer" />
    <CategoryFilter v-model="categoryId" :categories="inventory.categories" />
    <div class="mx-auto max-w-screen-xl px-4 pb-10">
      <h1 class="sr-only">{{ freezer.name }}</h1>
      <div v-if="cards.length" class="columns-1 md:columns-2 xl:columns-3 gap-3">
        <DrawerCard
          v-for="c in cards"
          :key="c.drawer.id"
          :drawer="c.drawer"
          :products="c.products"
          :total="c.total"
          :categories="inventory.categories"
          :today="today"
          :can-add="loggedIn"
          @select="openProduct"
        />
      </div>
      <p v-else-if="categoryId" class="py-8 text-center text-ink-muted">
        Ningún producto de {{ categoryName }} en {{ freezer.name }}.
        <button type="button" class="inline-flex items-center min-h-tap px-2 underline text-ink" @click="categoryId = null">Quitar filtro</button>
      </p>
      <p v-else class="py-8 text-center text-ink-muted">Este congelador no tiene cajones.</p>
    </div>
    <BottomSheet :open="!!selected" :label="selected?.name" @close="selected = null">
      <ProductDetail v-if="selected" :product="selected" :categories="inventory.categories" :location="location" @close="selected = null" />
    </BottomSheet>
  </div>
</template>
