<script setup lang="ts">
import { CircleAlert, Clock } from 'lucide-vue-next'
import type { Category, Product } from '~~/shared/types'

const props = defineProps<{ product: Product; categories: Category[]; today: string | null }>()
defineEmits<{ select: [] }>()

const own = computed(() => flattenCategories(props.categories).filter(c => props.product.categoryIds.includes(c.id)))
const main = computed(() => displayCategory(props.product.categoryIds, props.categories))
const bg = computed(() => main.value?.color ?? null)
const fg = computed(() => (bg.value ? textColorFor(bg.value) : null))
const dots = computed(() => own.value.filter(c => c.id !== main.value?.id))
const qty = computed(() => formatQuantity(props.product.quantity, props.product.unit))
const status = computed(() => (props.today ? expiryStatus(props.product.expiresAt, props.today) : null))
</script>

<template>
  <button
    type="button"
    class="chip"
    :style="{ '--chip-bg': bg ?? 'var(--color-sunken)', '--chip-fg': fg ?? 'var(--color-ink)' }"
    @click="$emit('select')"
  >
    <span v-if="dots.length" class="flex gap-1 mr-1.5 self-center" aria-hidden="true">
      <span v-for="d in dots" :key="d.id" class="dot" :style="{ background: d.color }" :title="d.name" />
    </span>
    <span class="min-w-0">
      <span class="font-medium">{{ product.name }}</span>
      <span v-if="qty" class="font-normal"> · {{ qty }}</span>
      <span v-if="own.length" class="sr-only">. Categorías: {{ own.map(c => c.name).join(', ') }}</span>
    </span>
    <span v-if="status === 'expired'" class="badge badge-expired"><CircleAlert class="size-3.5 shrink-0" :stroke-width="1.75" aria-hidden="true" />Caducado</span>
    <span v-else-if="status === 'soon'" class="badge badge-soon"><Clock class="size-3.5 shrink-0" :stroke-width="1.75" aria-hidden="true" />&lt; 2 meses</span>
  </button>
</template>
