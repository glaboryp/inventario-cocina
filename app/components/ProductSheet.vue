<script setup lang="ts">
import type { Product } from '~~/shared/types'

const props = defineProps<{ product: Product | null; drawerId?: string | null }>()
const emit = defineEmits<{ close: [] }>()

const { inventory } = useInventory()
const { loggedIn } = useUserSession()
const dirty = ref(false)

const open = computed(() => !!props.product || !!props.drawerId)
const location = computed(() => {
  const inv = inventory.value
  const target = props.product ?? { drawerId: props.drawerId } as Product
  if (!inv || !inv.drawers.some(d => d.id === target.drawerId)) return ''
  return placeLabel(inv, target)
})
const editable = ref(false)
watch(open, (v) => {
  if (v) editable.value = loggedIn.value || !props.product
  else dirty.value = false
}, { immediate: true })
const key = computed(() => props.product?.id ?? `new-${props.drawerId}`)

function close() {
  if (!dirty.value || confirmDiscard()) emit('close')
}
</script>

<template>
  <BottomSheet :open="open" :label="product?.name ?? 'Producto nuevo'" :guard="dirty && editable" @close="emit('close')">
    <template v-if="inventory && open">
      <ProductEditor v-if="editable" :key="key" :product="product" :drawer-id="drawerId ?? null" :location="location" @close="emit('close')" @cancel="close" @dirty="dirty = $event" />
      <ProductDetail v-else-if="product" :product="product" :categories="inventory.categories" :location="location" @close="emit('close')" />
    </template>
  </BottomSheet>
</template>
