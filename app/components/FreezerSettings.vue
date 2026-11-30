<script setup lang="ts">
import type { Drawer, Freezer, Inventory } from '~~/shared/types'

const props = defineProps<{ inventory: Inventory }>()
const { run, error, expired } = useSettingsRunner()
const newFreezer = ref('')
const newDrawer = reactive<Record<string, string>>({})

const freezers = computed(() => [...props.inventory.freezers].sort((a, b) => a.position - b.position))
const drawersOf = (f: Freezer) => props.inventory.drawers.filter(d => d.freezerId === f.id).sort((a, b) => a.position - b.position)

async function addFreezer() {
  const name = newFreezer.value.trim()
  if (name && await run('POST', '/api/freezers', { name })) newFreezer.value = ''
}
async function addDrawer(f: Freezer) {
  const name = (newDrawer[f.id] ?? '').trim()
  if (name && await run('POST', '/api/drawers', { freezerId: f.id, name })) newDrawer[f.id] = ''
}
function moveFreezer(f: Freezer, dir: -1 | 1) {
  const ids = moved(freezers.value.map(x => x.id), f.id, dir)
  if (ids) run('PUT', '/api/freezers/order', { ids })
}
function moveDrawer(f: Freezer, d: Drawer, dir: -1 | 1) {
  const ids = moved(drawersOf(f).map(x => x.id), d.id, dir)
  if (ids) run('PUT', '/api/drawers/order', { freezerId: f.id, ids })
}
function removeFreezer(f: Freezer) {
  if (confirm(freezerConfirm(props.inventory, f))) run('DELETE', `/api/freezers/${f.id}`)
}
function removeDrawer(d: Drawer) {
  if (confirm(drawerConfirm(props.inventory, d))) run('DELETE', `/api/drawers/${d.id}`)
}
</script>

<template>
  <section aria-labelledby="h-freezers">
    <h2 id="h-freezers" class="text-xl font-semibold tracking-tight">Congeladores y cajones</h2>
    <p v-if="error" class="mt-2 text-sm font-medium text-danger" role="alert">
      {{ error }} <NuxtLink v-if="expired" to="/login" class="underline">Entrar</NuxtLink>
    </p>
    <div class="mt-3 columns-1 lg:columns-2 gap-4">
      <div v-for="(f, i) in freezers" :key="f.id" class="drawer p-3">
        <SettingsRow :name="f.name" :label="`congelador ${f.name}`" :can-up="i > 0" :can-down="i < freezers.length - 1" @rename="run('PATCH', `/api/freezers/${f.id}`, { name: $event })" @up="moveFreezer(f, -1)" @down="moveFreezer(f, 1)" @remove="removeFreezer(f)" />
        <ul class="mt-3 ml-3 space-y-2 border-l border-line pl-3">
          <li v-for="(d, j) in drawersOf(f)" :key="d.id">
            <SettingsRow :name="d.name" :label="`cajón ${d.name}`" :can-up="j > 0" :can-down="j < drawersOf(f).length - 1" @rename="run('PATCH', `/api/drawers/${d.id}`, { name: $event })" @up="moveDrawer(f, d, -1)" @down="moveDrawer(f, d, 1)" @remove="removeDrawer(d)" />
          </li>
        </ul>
        <form class="mt-3 ml-3 flex gap-2 pl-3" @submit.prevent="addDrawer(f)">
          <input v-model="newDrawer[f.id]" class="field min-w-0 flex-1" :aria-label="`Nuevo cajón en ${f.name}`" placeholder="Nuevo cajón" maxlength="120">
          <button type="submit" class="act h-tap-lg px-4">Añadir</button>
        </form>
      </div>
    </div>
    <form class="mt-3 flex max-w-md gap-2" @submit.prevent="addFreezer">
      <input v-model="newFreezer" class="field min-w-0 flex-1" aria-label="Nuevo congelador" placeholder="Nuevo congelador" maxlength="120">
      <button type="submit" class="act h-tap-lg px-4">Añadir</button>
    </form>
  </section>
</template>
