<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import type { Category } from '~~/shared/types'

const props = defineProps<{ categories: Category[]; modelValue: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [ids: string[]] }>()

const roots = computed(() => props.categories.filter(c => c.parentId === null).sort((a, b) => a.position - b.position))
const childrenOf = (id: string) => props.categories.filter(c => c.parentId === id).sort((a, b) => a.position - b.position)
const on = (id: string) => props.modelValue.includes(id)
const toggle = (id: string) => emit('update:modelValue', toggleCategory(props.modelValue, id, props.categories))
const style = (c: Category) => ({ '--chip-bg': c.color, '--chip-fg': textColorFor(c.color) })
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <template v-for="r in roots" :key="r.id">
      <button type="button" :aria-pressed="on(r.id)" :class="on(r.id) ? 'chip font-semibold' : 'fchip rounded-chip! h-tap'" :style="on(r.id) ? style(r) : undefined" @click="toggle(r.id)">
        <Check v-if="on(r.id)" class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
        <span v-else class="swatch" :style="{ background: r.color }" />{{ r.name }}
      </button>
      <div v-if="on(r.id) && childrenOf(r.id).length" role="group" :aria-label="`Dentro de ${r.name}`" class="w-full flex flex-wrap items-center gap-2 pl-3 ml-1 py-1">
        <span class="w-full text-sm text-ink-muted">Dentro de {{ r.name }}</span>
        <button v-for="c in childrenOf(r.id)" :key="c.id" type="button" :aria-pressed="on(c.id)" :class="on(c.id) ? 'chip font-semibold' : 'fchip rounded-chip! h-tap'" :style="on(c.id) ? style(c) : undefined" @click="toggle(c.id)">
          <Check v-if="on(c.id)" class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
          <span v-else class="swatch" :style="{ background: c.color }" />{{ c.name }}
        </button>
      </div>
    </template>
  </div>
</template>
