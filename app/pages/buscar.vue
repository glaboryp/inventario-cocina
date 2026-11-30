<script setup lang="ts">
import type { Product } from '~~/shared/types'

const { inventory } = useInventory()
const today = useToday()
const query = ref('')
const selected = ref<Product | null>(null)
const input = ref<HTMLInputElement | null>(null)
onMounted(() => input.value?.focus())

const results = computed(() => (inventory.value ? searchProducts(inventory.value, query.value) : []))
const place = (p: Product) => {
  const { freezer, drawer } = locationOf(inventory.value!, p)
  return `${freezer.name} / ${drawer.name}`
}
function openProduct(p: Product) {
  // Task 11: when loggedIn, open the editor here instead of the read-only detail
  selected.value = p
}
</script>

<template>
  <div v-if="inventory" class="mx-auto max-w-3xl px-4 pt-6 pb-12">
    <h1 class="text-2xl font-semibold tracking-tight">Buscar</h1>
    <label class="label mt-4" for="q">Nombre del producto</label>
    <input id="q" ref="input" v-model="query" type="search" class="field" autocomplete="off" enterkeyhint="search">
    <ul v-if="results.length" class="mt-4 space-y-2" aria-live="polite">
      <li v-for="p in results" :key="p.id" class="flex flex-col items-start gap-1">
        <ProductChip :product="p" :categories="inventory.categories" :today="today" @select="openProduct(p)" />
        <span class="text-sm text-ink-muted">{{ place(p) }}</span>
      </li>
    </ul>
    <p v-else-if="query.trim()" class="py-8 text-center text-ink-muted" role="status">No hay nada con ese nombre</p>
    <BottomSheet :open="!!selected" :label="selected?.name" @close="selected = null">
      <ProductDetail v-if="selected" :product="selected" :categories="inventory.categories" :location="place(selected)" @close="selected = null" />
    </BottomSheet>
  </div>
</template>
