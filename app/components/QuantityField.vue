<script setup lang="ts">
import type { Unit } from '~~/shared/types'

const props = defineProps<{ quantity: number | null; unit: Unit | null }>()
const emit = defineEmits<{ 'update:quantity': [value: number | null]; 'update:unit': [value: Unit] }>()

const units: { value: Unit; label: string }[] = [
  { value: 'unidades', label: 'Unidades' },
  { value: 'g', label: 'Gramos' },
  { value: 'porciones', label: 'Porciones' },
  { value: 'litros', label: 'Litros' },
]
const steps = computed(() => stepsFor(props.unit ?? 'unidades'))
const abs = (s: number) => Math.abs(s).toLocaleString('es-ES')

function setUnit(unit: Unit) {
  emit('update:unit', unit)
  if (unit !== 'litros' && props.quantity !== null) emit('update:quantity', Math.round(props.quantity))
}
function onChange(e: Event) {
  const el = e.target as HTMLInputElement
  const value = parseQuantity(el.value, props.unit)
  emit('update:quantity', value)
  el.value = formatInput(value)
}
</script>

<template>
  <fieldset>
    <legend class="label">Cantidad</legend>
    <div class="flex items-stretch gap-1.5">
      <button v-for="s in steps.slice(0, 2)" :key="s" type="button" class="step" :aria-label="`Restar ${abs(s)}`" @click="emit('update:quantity', applyStep(quantity, s))">−{{ abs(s) }}</button>
      <input class="qty-input" :inputmode="unit === 'litros' ? 'decimal' : 'numeric'" :value="formatInput(quantity)" placeholder="—" aria-label="Cantidad" @change="onChange">
      <button v-for="s in steps.slice(2)" :key="s" type="button" class="step" :aria-label="`Sumar ${abs(s)}`" @click="emit('update:quantity', applyStep(quantity, s))">+{{ abs(s) }}</button>
    </div>
    <div role="radiogroup" aria-label="Unidad" class="mt-2 grid grid-cols-4 gap-1 p-1 rounded-control bg-sunken">
      <button v-for="u in units" :key="u.value" type="button" role="radio" class="seg" :aria-checked="unit === u.value" @click="setUnit(u.value)">{{ u.label }}</button>
    </div>
  </fieldset>
</template>
