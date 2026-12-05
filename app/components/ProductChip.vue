<script setup lang="ts">
import { Check, CircleAlert, Clock } from 'lucide-vue-next'
import type { Category, Product } from '~~/shared/types'

const props = withDefaults(defineProps<{ product: Product; categories: Category[]; today: string | null; selected?: boolean; holdable?: boolean }>(), { selected: undefined })
const emit = defineEmits<{ select: []; hold: [] }>()

let timer: ReturnType<typeof setTimeout> | undefined
let start = { x: 0, y: 0 }
let held = false
function down(e: PointerEvent) {
  if (!props.holdable || e.button !== 0) return
  held = false
  start = { x: e.clientX, y: e.clientY }
  clearTimeout(timer)
  timer = setTimeout(() => { held = true; emit('hold') }, 500)
}
function cancel() { clearTimeout(timer) }
function move(e: PointerEvent) {
  if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) cancel()
}
function click() {
  if (held) held = false
  else emit('select')
}
onBeforeUnmount(cancel)

const own = computed(() => flattenCategories(props.categories).filter(c => props.product.categoryIds.includes(c.id)))
const main = computed(() => displayCategory(props.product, props.categories))
const bg = computed(() => main.value?.color ?? null)
const fg = computed(() => (bg.value ? textColorFor(bg.value) : null))
const dots = computed(() => dotCategories(props.product, props.categories))
const qty = computed(() => formatQuantity(props.product.quantity, props.product.unit))
const shortQty = computed(() => formatQuantity(props.product.quantity, props.product.unit, true))
const status = computed(() => (props.today ? expiryStatus(props.product.expiresAt, props.today) : null))
</script>

<template>
  <button
    type="button"
    class="chip compact:min-h-0 compact:gap-1.5 compact:px-2 compact:py-1 compact:text-sm"
    :class="{ 'select-none [-webkit-touch-callout:none]': holdable }"
    :style="{ '--chip-bg': bg ?? 'var(--color-sunken)', '--chip-fg': fg ?? 'var(--color-ink)' }"
    :aria-pressed="selected"
    @click="click"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="cancel"
    @pointercancel="cancel"
    @pointerleave="cancel"
    @contextmenu="holdable && $event.preventDefault()"
  >
    <Check v-if="selected" class="size-4 shrink-0" :stroke-width="2" aria-hidden="true" />
    <span v-if="dots.length" class="flex gap-1 mr-1.5 self-center" aria-hidden="true">
      <span v-for="d in dots" :key="d.id" class="dot" :style="{ background: d.color }" :title="d.name" />
    </span>
    <span class="min-w-0">
      <span class="font-medium">{{ product.name }}</span>
      <span v-if="qty" class="font-normal compact:hidden"> · {{ qty }}</span>
      <span v-if="qty" class="font-normal hidden compact:inline"> · {{ shortQty }}</span>
      <span v-if="own.length" class="sr-only">. Categorías: {{ own.map(c => c.name).join(', ') }}</span>
    </span>
    <span v-if="status === 'expired'" class="badge badge-expired compact:h-5 compact:px-1"><CircleAlert class="size-3.5 shrink-0" :stroke-width="1.75" aria-hidden="true" /><span class="compact:sr-only">Caducado</span></span>
    <span v-else-if="status === 'soon'" class="badge badge-soon compact:h-5 compact:px-1"><Clock class="size-3.5 shrink-0" :stroke-width="1.75" aria-hidden="true" /><span class="compact:sr-only">&lt; 2 meses</span></span>
  </button>
</template>
