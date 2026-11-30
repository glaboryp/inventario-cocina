<script setup lang="ts">
import { CircleAlert } from 'lucide-vue-next'
import type { Freezer } from '~~/shared/types'

defineProps<{ freezers: Freezer[]; selected: string; expired: Record<string, number> }>()
defineEmits<{ select: [id: string] }>()
</script>

<template>
  <nav class="bg-surface border-b border-line" aria-label="Congeladores">
    <div role="tablist" class="mx-auto max-w-screen-xl flex gap-2 overflow-x-auto px-2 sm:px-4 no-scrollbar">
      <button v-for="f in freezers" :key="f.id" type="button" role="tab" class="tab" :aria-selected="f.id === selected" @click="$emit('select', f.id)">
        <span>{{ f.name }}</span>
        <span v-if="expired[f.id]" class="tab-count">
          <CircleAlert class="size-3.5 shrink-0" :stroke-width="1.75" aria-hidden="true" />{{ expired[f.id] }}<span class="sr-only"> caducados</span>
        </span>
      </button>
    </div>
  </nav>
</template>
