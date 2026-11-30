<script setup lang="ts">
import type { Category, Inventory } from '~~/shared/types'

const props = defineProps<{ inventory: Inventory }>()
const { run, reorder, order, busy, error, expired } = useSettingsRunner()
const draft = reactive({ name: '', color: '#4f8cff', parentId: '' })

const flat = computed(() => {
  const all = flattenCategories(props.inventory.categories)
  return ordered(all.filter(c => c.parentId === null), order.root)
    .flatMap(r => [r, ...ordered(all.filter(c => c.parentId === r.id), order[r.id])])
})
const moveClass = 'transition-transform duration-200 ease-out motion-reduce:transition-none'
const roots = computed(() => flat.value.filter(c => c.parentId === null))
const siblings = (c: Category) => flat.value.filter(x => x.parentId === c.parentId).map(x => x.id)
const hasChildren = (c: Category) => props.inventory.categories.some(x => x.parentId === c.id)
const body = (c: Category, patch: Partial<Category>) => ({ name: c.name, color: c.color, parentId: c.parentId, ...patch })

async function add() {
  const name = draft.name.trim()
  if (name && await run('POST', '/api/categories', { name, color: draft.color, parentId: draft.parentId || null })) draft.name = ''
}
function patch(c: Category, p: Partial<Category>) {
  run('PATCH', `/api/categories/${c.id}`, body(c, p))
}
function move(c: Category, dir: -1 | 1) {
  const ids = moved(siblings(c), c.id, dir)
  if (ids) reorder(c.parentId ?? 'root', '/api/categories/order', ids)
}
function remove(c: Category) {
  if (confirm(categoryConfirm(props.inventory, c))) run('DELETE', `/api/categories/${c.id}`)
}
</script>

<template>
  <section aria-labelledby="h-categories">
    <h2 id="h-categories" class="text-xl font-semibold tracking-tight">Categorías</h2>
    <p v-if="error" class="mt-2 text-sm font-medium text-danger" role="alert">
      {{ error }} <NuxtLink v-if="expired" to="/login" class="underline">Entrar</NuxtLink>
    </p>
    <TransitionGroup tag="ul" :move-class="moveClass" class="mt-3 drawer px-3 divide-y divide-line">
      <li v-for="c in flat" :key="c.id" class="py-3" :class="c.parentId ? 'pl-6' : ''">
        <SettingsRow :name="c.name" :label="`categoría ${c.name}`" :can-up="siblings(c).indexOf(c.id) > 0 && !busy[c.parentId ?? 'root']" :can-down="siblings(c).indexOf(c.id) < siblings(c).length - 1 && !busy[c.parentId ?? 'root']" @rename="patch(c, { name: $event })" @up="move(c, -1)" @down="move(c, 1)" @remove="remove(c)">
          <input type="color" :value="c.color" class="h-tap-lg w-tap-lg cursor-pointer rounded-control border border-control bg-surface p-1" :aria-label="`Color de ${c.name}`" @change="patch(c, { color: ($event.target as HTMLInputElement).value })">
          <select :value="c.parentId ?? ''" class="field w-auto max-w-40" :aria-label="`Categoría padre de ${c.name}`" @change="patch(c, { parentId: ($event.target as HTMLSelectElement).value || null })">
            <option value="">Principal</option>
            <template v-if="!hasChildren(c)">
              <option v-for="r in roots.filter(r => r.id !== c.id)" :key="r.id" :value="r.id">{{ r.name }}</option>
            </template>
          </select>
        </SettingsRow>
      </li>
    </TransitionGroup>
    <form class="mt-3 flex flex-wrap gap-2" @submit.prevent="add">
      <input v-model="draft.name" class="field min-w-0 flex-1 basis-48" aria-label="Nueva categoría" placeholder="Nueva categoría" maxlength="120">
      <input v-model="draft.color" type="color" class="h-tap-lg w-tap-lg cursor-pointer rounded-control border border-control bg-surface p-1" aria-label="Color de la nueva categoría">
      <select v-model="draft.parentId" class="field w-auto" aria-label="Categoría padre de la nueva">
        <option value="">Principal</option>
        <option v-for="r in roots" :key="r.id" :value="r.id">{{ r.name }}</option>
      </select>
      <button type="submit" class="act h-tap-lg px-4">Añadir</button>
    </form>
  </section>
</template>
