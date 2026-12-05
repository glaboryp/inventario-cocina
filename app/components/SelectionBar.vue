<script setup lang="ts">
import { ArrowLeftRight, Copy, Trash2, X } from 'lucide-vue-next'

const props = defineProps<{ ids: string[] }>()
const emit = defineEmits<{ done: []; cancel: [] }>()

const { inventory } = useInventory()
const { send } = useApi()
const { fetch: fetchSession } = useUserSession()
const flash = useState<string>('flash', () => '')

const mode = ref<'idle' | 'delete' | 'move'>('idle')
const busy = ref(false)
const error = ref('')
const n = computed(() => props.ids.length)
const plural = (one: string, many: string) => (n.value === 1 ? `1 ${one}` : `${n.value} ${many}`)

async function run(body: object, done: string) {
  error.value = ''
  busy.value = true
  try {
    await send('POST', '/api/products/bulk', { ...body, ids: props.ids }, 'Algún producto ya no existe. Revisa la selección.')
    flash.value = done
    emit('done')
  }
  catch (e) {
    const err = e as Error & { status?: number }
    error.value = err.message
    mode.value = 'idle'
    if (err.status === 401) {
      flash.value = err.message
      fetchSession()
    }
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="fixed inset-x-0 bottom-0 z-20 bg-surface border-t border-line shadow-pop">
    <div class="mx-auto max-w-screen-xl px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <p v-if="error" class="mb-2 text-sm font-medium text-danger" role="alert">{{ error }}</p>
      <template v-if="mode === 'delete'">
        <p class="mb-2 font-medium">¿Eliminar {{ plural('producto', 'productos') }}?</p>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" class="act text-danger" :disabled="busy" @click="run({ action: 'delete' }, plural('producto eliminado', 'productos eliminados'))">Eliminar</button>
          <button type="button" class="act" @click="mode = 'idle'">Cancelar</button>
        </div>
      </template>
      <template v-else-if="mode === 'move' && inventory">
        <p class="mb-2 font-medium">Mover {{ plural('producto', 'productos') }}</p>
        <DrawerPicker :inventory="inventory" current="" @pick="run({ action: 'move', drawerId: $event }, plural('producto movido', 'productos movidos'))" @back="mode = 'idle'" />
      </template>
      <template v-else>
        <p class="mb-2 font-medium tabular-nums" role="status">{{ n === 1 ? '1 seleccionado' : `${n} seleccionados` }}</p>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button type="button" class="act" :disabled="busy || !n" @click="mode = 'move'"><ArrowLeftRight class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />Mover</button>
          <button type="button" class="act" :disabled="busy || !n" @click="run({ action: 'copy' }, plural('copia creada', 'copias creadas'))"><Copy class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />Duplicar</button>
          <button type="button" class="act text-danger" :disabled="busy || !n" @click="mode = 'delete'"><Trash2 class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />Eliminar</button>
          <button type="button" class="act" :disabled="busy" @click="emit('cancel')"><X class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />Cancelar</button>
        </div>
      </template>
    </div>
  </div>
</template>
