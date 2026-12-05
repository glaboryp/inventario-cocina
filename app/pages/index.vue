<script setup lang="ts">
import { Rows4, SquareCheck } from 'lucide-vue-next'
import type { Product } from '~~/shared/types'

const { inventory, refresh } = useInventory()
const today = useToday()
const route = useRoute()
const { loggedIn } = useUserSession()
const compact = useCookie<boolean>('compact', { default: () => false, maxAge: 60 * 60 * 24 * 365 })

const freezerId = computed(() => {
  const inv = inventory.value
  const q = route.query.c
  return inv?.freezers.find(f => f.id === q)?.id ?? inv?.freezers[0]?.id ?? ''
})
const freezer = computed(() => inventory.value?.freezers.find(f => f.id === freezerId.value))
const categoryId = ref<string | null>(null)
const selected = ref<Product | null>(null)
const adding = ref<string | null>(null)
const selection = ref<Set<string> | null>(null)
const selectedIds = computed(() => {
  const sel = selection.value
  return sel ? (inventory.value?.products ?? []).filter(p => sel.has(p.id)).map(p => p.id) : []
})
watch(loggedIn, (v) => { if (!v) selection.value = null })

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

function selectFreezer(id: string) {
  navigateTo({ query: { c: id } }, { replace: true })
}
function toggle(p: Product) {
  const sel = selection.value!
  if (!sel.delete(p.id)) sel.add(p.id)
}
function openProduct(p: Product) {
  if (selection.value) toggle(p)
  else selected.value = p
}
function hold(p: Product) {
  if (!loggedIn.value) return
  if (selection.value) toggle(p)
  else selection.value = new Set([p.id])
}
</script>

<template>
  <div v-if="inventory && freezer">
    <FreezerTabs :freezers="inventory.freezers" :selected="freezerId" :expired="expiredByFreezer" @select="selectFreezer" />
    <CategoryFilter v-model="categoryId" :categories="inventory.categories" />
    <div class="mx-auto max-w-screen-xl px-4" :class="[selection ? 'pb-48 sm:pb-32' : 'pb-10', { compact }]">
      <h1 class="sr-only">{{ freezer.name }}</h1>
      <div v-if="cards.length" class="flex justify-end gap-2 mb-2">
        <button type="button" class="act px-3" :aria-pressed="compact" @click="compact = !compact"><Rows4 class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />Compacto</button>
        <button v-if="loggedIn" type="button" class="act px-3" :class="{ invisible: selection }" @click="selection = new Set()"><SquareCheck class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />Seleccionar</button>
      </div>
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
          :selection="selection"
          :holdable="loggedIn"
          @select="openProduct"
          @hold="hold"
          @add="adding = c.drawer.id"
        />
      </div>
      <p v-else-if="categoryId" class="py-8 text-center text-ink-muted">
        Ningún producto de {{ categoryName }} en {{ freezer.name }}.
        <button type="button" class="inline-flex items-center min-h-tap px-2 underline text-ink" @click="categoryId = null">Quitar filtro</button>
      </p>
      <p v-else class="py-8 text-center text-ink-muted">Este congelador no tiene cajones.</p>
    </div>
    <SelectionBar v-if="selection" :ids="selectedIds" @done="selection = null" @cancel="selection = null" />
    <ProductSheet :product="selected" :drawer-id="adding" @close="selected = null; adding = null" />
  </div>
  <div v-else class="mx-auto max-w-screen-xl px-4 py-10 text-center text-ink-muted">
    <template v-if="!inventory">
      <p>No se ha podido cargar el inventario.</p>
      <button type="button" class="act mt-3 px-4" @click="refresh()">Reintentar</button>
    </template>
    <template v-else>
      <p>Aún no hay congeladores.</p>
      <NuxtLink v-if="loggedIn" to="/ajustes" class="act mt-3 px-4">Ir a Ajustes</NuxtLink>
    </template>
  </div>
</template>
