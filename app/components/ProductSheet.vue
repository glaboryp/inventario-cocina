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
  if (!inv) return ''
  const drawer = inv.drawers.find(d => d.id === (props.product?.drawerId ?? props.drawerId))
  const freezer = inv.freezers.find(f => f.id === drawer?.freezerId)
  return drawer && freezer ? `${freezer.name} / ${drawer.name}` : ''
})
const editable = computed(() => loggedIn.value || !props.product)
const key = computed(() => props.product?.id ?? `new-${props.drawerId}`)

function close() {
  if (dirty.value && !confirm('Hay cambios sin guardar. ¿Descartarlos?')) return
  emit('close')
}
watch(open, (v) => { if (!v) dirty.value = false })
</script>

<template>
  <BottomSheet :open="open" :label="product?.name ?? 'Producto nuevo'" :guard="dirty && editable" @close="emit('close')">
    <template v-if="inventory && open">
      <ProductEditor v-if="editable" :key="key" :product="product" :drawer-id="drawerId ?? null" :location="location" @close="emit('close')" @cancel="close" @dirty="dirty = $event" />
      <ProductDetail v-else-if="product" :product="product" :categories="inventory.categories" :location="location" @close="emit('close')" />
    </template>
  </BottomSheet>
</template>
