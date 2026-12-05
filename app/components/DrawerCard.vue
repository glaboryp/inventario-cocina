<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import type { Category, Drawer, Product } from '~~/shared/types'

const props = defineProps<{ drawer: Drawer; products: Product[]; total: number; categories: Category[]; today: string | null; canAdd: boolean; selection: Set<string> | null; holdable: boolean }>()
defineEmits<{ select: [product: Product]; add: []; hold: [product: Product] }>()

const sorted = computed(() => [...props.products].sort((a, b) => a.name.localeCompare(b.name, 'es')))
</script>

<template>
  <section class="drawer compact:mb-2" :aria-labelledby="`d-${drawer.id}`">
    <header class="flex items-center gap-3 pl-4 pr-2 pt-2 pb-1 min-h-tap compact:min-h-0 compact:pl-3 compact:pt-1 compact:pb-0.5">
      <h2 :id="`d-${drawer.id}`" class="text-lg compact:text-base font-semibold leading-6 text-ink">{{ drawer.name }}</h2>
      <span class="text-sm text-ink-muted tabular-nums whitespace-nowrap">{{ total }} {{ total === 1 ? 'producto' : 'productos' }}</span>
      <span class="flex-1" />
      <button v-if="canAdd" type="button" class="icon-btn shrink-0 -mr-2 compact:size-9 compact:-mr-1" :aria-label="`Añadir producto a ${drawer.name}`" @click="$emit('add')">
        <Plus class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
      </button>
    </header>
    <div v-if="sorted.length" class="flex flex-wrap gap-2 px-3 pb-3 compact:gap-1.5 compact:px-2 compact:pb-2">
      <ProductChip v-for="p in sorted" :key="p.id" :product="p" :categories="categories" :today="today" @select="$emit('select', p)" :selected="selection ? selection.has(p.id) : undefined" :holdable="holdable" @hold="$emit('hold', p)" />
    </div>
    <p v-else class="mx-3 mb-3 px-3 py-4 compact:mx-2 compact:mb-2 compact:py-2 rounded-control border border-dashed border-line-strong text-sm text-ink-muted text-center">Vacío</p>
  </section>
</template>
