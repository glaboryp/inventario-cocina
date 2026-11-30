<script setup lang="ts">
import { CircleAlert, Clock } from 'lucide-vue-next'
import type { Product } from '~~/shared/types'

const { inventory } = useInventory()
const today = useToday()
const selected = ref<Product | null>(null)

const sections = computed(() => {
  if (!inventory.value || !today.value) return null
  const all = expiringProducts(inventory.value, today.value)
  const expired = all.filter(p => p.expiresAt! < today.value!)
  return [
    { key: 'expired', title: 'Caducado', icon: CircleAlert, tone: 'text-expired', items: expired },
    { key: 'soon', title: 'Caduca en menos de 2 meses', icon: Clock, tone: 'text-soon', items: all.slice(expired.length) },
  ].filter(s => s.items.length)
})
const place = (p: Product) => {
  const { freezer, drawer } = locationOf(inventory.value!, p)
  return `${freezer.name} / ${drawer.name}`
}
const color = (p: Product) => displayCategory(p.categoryIds, inventory.value!.categories)?.color
const when = (p: Product) => {
  const d = daysBetween(today.value!, p.expiresAt!)
  if (d === 0) return 'hoy'
  return d < 0 ? `hace ${-d} ${d === -1 ? 'día' : 'días'}` : `en ${d} ${d === 1 ? 'día' : 'días'}`
}
function openProduct(p: Product) {
  // Task 11: when loggedIn, open the editor here instead of the read-only detail
  selected.value = p
}
</script>

<template>
  <div v-if="inventory" class="mx-auto max-w-3xl px-4 pt-6 pb-12">
    <h1 class="text-2xl font-semibold tracking-tight">Caduca pronto</h1>
    <p class="mt-1 text-ink-muted">Todos los congeladores, por fecha de caducidad.</p>
    <div v-if="sections" class="mt-6">
      <p v-if="!sections.length" class="py-8 text-center text-ink-muted">Nada caducado ni a punto de caducar</p>
      <section v-for="s in sections" :key="s.key" class="mt-8 first:mt-0">
        <h2 class="flex items-baseline gap-2 mb-3 text-lg font-semibold">
          <component :is="s.icon" class="size-5 self-center shrink-0" :class="s.tone" :stroke-width="1.75" aria-hidden="true" />
          {{ s.title }}<span class="text-base font-normal text-ink-muted tabular-nums">{{ s.items.length }}</span>
        </h2>
        <ul class="bg-surface border border-line rounded-card divide-y divide-line overflow-hidden">
          <li v-for="p in s.items" :key="p.id">
            <button type="button" class="w-full flex items-center gap-3 min-h-16 px-4 py-3 text-left hover:bg-ground transition-colors duration-150" @click="openProduct(p)">
              <span class="size-4 rounded-[4px] shrink-0 bg-sunken" :style="{ background: color(p), boxShadow: 'inset 0 0 0 1px rgb(15 23 32 / .16)' }" aria-hidden="true" />
              <span class="min-w-0 flex-1">
                <span class="block text-base font-medium leading-6">{{ p.name }}<span v-if="formatQuantity(p.quantity, p.unit)" class="text-ink-muted font-normal"> · {{ formatQuantity(p.quantity, p.unit) }}</span></span>
                <span class="block text-sm text-ink-muted leading-5">{{ place(p) }}</span>
              </span>
              <span class="text-right shrink-0">
                <span class="block text-sm font-medium tabular-nums leading-5">{{ formatDate(p.expiresAt) }}</span>
                <span class="block text-sm tabular-nums leading-5" :class="s.tone">{{ when(p) }}</span>
              </span>
            </button>
          </li>
        </ul>
      </section>
    </div>
    <BottomSheet :open="!!selected" :label="selected?.name" @close="selected = null">
      <ProductDetail v-if="selected" :product="selected" :categories="inventory.categories" :location="place(selected)" @close="selected = null" />
    </BottomSheet>
  </div>
</template>
