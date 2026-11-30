<script setup lang="ts">
import type { Category } from '~~/shared/types'

defineProps<{ categories: Category[]; modelValue: string | null }>()
defineEmits<{ 'update:modelValue': [id: string | null] }>()
</script>

<template>
  <div class="mx-auto max-w-screen-xl">
    <div class="flex gap-2 overflow-x-auto px-4 py-3 no-scrollbar md:flex-wrap md:overflow-visible" role="group" aria-label="Filtrar por categoría">
      <button type="button" class="fchip" :aria-pressed="modelValue === null" @click="$emit('update:modelValue', null)">Todas</button>
      <button v-for="c in flattenCategories(categories)" :key="c.id" type="button" class="fchip" :aria-pressed="modelValue === c.id" @click="$emit('update:modelValue', modelValue === c.id ? null : c.id)">
        <span class="swatch" :style="{ background: c.color }" />{{ c.name }}
      </button>
    </div>
  </div>
</template>
