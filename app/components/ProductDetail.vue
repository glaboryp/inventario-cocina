<script setup lang="ts">
import { X } from 'lucide-vue-next'
import type { Category, Product } from '~~/shared/types'

const props = defineProps<{ product: Product; categories: Category[]; location: string }>()
defineEmits<{ close: [] }>()

const main = computed(() => displayCategory(props.product.categoryIds, props.categories))
const own = computed(() => flattenCategories(props.categories).filter(c => props.product.categoryIds.includes(c.id)))
const qty = computed(() => formatQuantity(props.product.quantity, props.product.unit))
const date = (d: string | null) => (d ? d.split('-').reverse().join('/') : '—')
</script>

<template>
  <header class="flex items-start gap-3 px-4 sm:px-6 pt-3 sm:pt-5 pb-3">
    <span class="mt-1.5 size-4 rounded-[4px] shrink-0 bg-sunken" :style="{ background: main?.color, boxShadow: 'inset 0 0 0 1px rgb(15 23 32 / .16)' }" aria-hidden="true" />
    <div class="min-w-0 flex-1">
      <h2 class="text-xl font-semibold leading-7">{{ product.name }}</h2>
      <p class="text-sm text-ink-muted">{{ location }}</p>
    </div>
    <button type="button" class="icon-btn -mr-2 -mt-1" aria-label="Cerrar" @click="$emit('close')">
      <X class="size-6 shrink-0" :stroke-width="1.75" aria-hidden="true" />
    </button>
  </header>
  <dl class="px-4 sm:px-6 pb-6 grid grid-cols-2 gap-x-4 gap-y-4 text-base">
    <div><dt class="text-sm font-medium text-ink-muted">Cantidad</dt><dd class="tabular-nums">{{ qty || '—' }}</dd></div>
    <div><dt class="text-sm font-medium text-ink-muted">Categorías</dt><dd>{{ own.map(c => c.name).join(', ') || 'Sin categoría' }}</dd></div>
    <div><dt class="text-sm font-medium text-ink-muted">Congelado</dt><dd class="tabular-nums">{{ date(product.frozenAt) }}</dd></div>
    <div><dt class="text-sm font-medium text-ink-muted">Caducidad</dt><dd class="tabular-nums">{{ date(product.expiresAt) }}</dd></div>
    <div v-if="product.description" class="col-span-2"><dt class="text-sm font-medium text-ink-muted">Descripción</dt><dd class="whitespace-pre-line">{{ product.description }}</dd></div>
  </dl>
</template>
