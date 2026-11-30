<script setup lang="ts">
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-vue-next'

const props = defineProps<{ name: string; label: string; canUp: boolean; canDown: boolean }>()
const emit = defineEmits<{ rename: [name: string]; up: []; down: []; remove: [] }>()

function onChange(e: Event) {
  const el = e.target as HTMLInputElement
  const value = el.value.trim()
  if (value && value !== props.name) emit('rename', value)
  else el.value = props.name
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-1">
    <input :value="name" class="field min-w-0 flex-1 basis-0 truncate" :aria-label="`Nombre de ${label}`" maxlength="120" @change="onChange" @keydown.enter.prevent="($event.target as HTMLInputElement).blur()">
    <div class="flex shrink-0">
    <button type="button" class="icon-btn" :disabled="!canUp" :aria-label="`Subir ${label}`" @click="emit('up')">
      <ArrowUp class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
    </button>
    <button type="button" class="icon-btn" :disabled="!canDown" :aria-label="`Bajar ${label}`" @click="emit('down')">
      <ArrowDown class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
    </button>
    <button type="button" class="icon-btn text-danger" :aria-label="`Eliminar ${label}`" @click="emit('remove')">
      <Trash2 class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
    </button>
    </div>
    <div v-if="$slots.default" class="order-last flex w-full items-center gap-2"><slot /></div>
  </div>
</template>
