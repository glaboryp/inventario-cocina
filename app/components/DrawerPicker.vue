<script setup lang="ts">
import type { Inventory } from '~~/shared/types'

const props = defineProps<{ inventory: Inventory; current: string }>()
defineEmits<{ pick: [drawerId: string]; back: [] }>()
const byPos = <T extends { position: number }>(xs: T[]) => [...xs].sort((a, b) => a.position - b.position)
const freezers = computed(() => byPos(props.inventory.freezers))
const drawersOf = (id: string) => byPos(props.inventory.drawers.filter(d => d.freezerId === id))
</script>

<template>
  <div>
    <div class="max-h-[30dvh] overflow-y-auto">
      <section v-for="f in freezers" :key="f.id" class="mb-3">
        <h3 class="text-sm font-medium text-ink-muted mb-1">{{ f.name }}</h3>
        <div class="flex flex-col gap-2">
          <button v-for="d in drawersOf(f.id)" :key="d.id" type="button" class="act justify-start px-3" :disabled="d.id === current" @click="$emit('pick', d.id)">{{ d.name }}</button>
        </div>
      </section>
    </div>
    <button type="button" class="act w-full mt-1" @click="$emit('back')">Volver</button>
  </div>
</template>
