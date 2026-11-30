<script setup lang="ts">
import { ArrowLeftRight, Check, Copy, Trash2, X } from 'lucide-vue-next'
import type { Product } from '~~/shared/types'

const props = defineProps<{ product: Product | null; drawerId: string | null; location: string }>()
const emit = defineEmits<{ close: []; cancel: []; dirty: [value: boolean] }>()

const { inventory } = useInventory()
const { send } = useApi()
const { fetch: fetchSession } = useUserSession()
const categories = computed(() => inventory.value?.categories ?? [])

const blank = (): ProductForm => {
  const frozenAt = todayLocal()
  return { drawerId: props.drawerId!, name: '', quantity: null, unit: 'unidades', frozenAt, expiresAt: defaultExpiry(frozenAt), description: null, categoryIds: [], colorCategoryId: null }
}
const toForm = (p: Product): ProductForm => ({ drawerId: p.drawerId, name: p.name, quantity: p.quantity, unit: p.unit, frozenAt: p.frozenAt, expiresAt: p.expiresAt, description: p.description, categoryIds: [...p.categoryIds], colorCategoryId: displayCategory(p, categories.value)?.id ?? null })

const form = reactive<ProductForm>(props.product ? toForm(props.product) : blank())
const initial = JSON.stringify(form)
const dirty = computed(() => JSON.stringify(form) !== initial)
watch(dirty, v => emit('dirty', v), { immediate: true })

const mode = ref<'edit' | 'move' | 'delete' | 'zero'>('edit')
const error = ref<{ message: string; status?: number } | null>(null)
const notice = ref('')
const busy = ref(false)
watch(mode, () => { notice.value = '' })
watch(() => form.quantity, () => { if (mode.value === 'zero') mode.value = 'edit' })
const qtyInput = ref<HTMLElement>()

const own = computed(() => flattenCategories(categories.value).filter(c => form.categoryIds.includes(c.id)))
const main = computed(() => displayCategory(form, categories.value))
const status = computed(() => (form.expiresAt && import.meta.client ? expiryStatus(form.expiresAt, todayLocal()) : null))
const nameInput = computed({ get: () => form.name, set: v => (form.name = v) })

function setFrozenAt(value: string) {
  const frozenAt = value || null
  form.expiresAt = nextExpiry(form.frozenAt, form.expiresAt, frozenAt)
  form.frozenAt = frozenAt
}

const flash = useState<string>('flash', () => '')

function onNotFound(fallback: string) {
  const r = resolveNotFound(inventory.value, { productId: props.product?.id ?? null, drawerId: form.drawerId, categoryIds: form.categoryIds })
  if (r.kind === 'stale') {
    form.categoryIds = r.categoryIds
    if (form.colorCategoryId && !r.categoryIds.includes(form.colorCategoryId)) form.colorCategoryId = r.categoryIds[0] ?? null
    error.value = { message: 'El cajón o una categoría ya no existe. Revisa y vuelve a guardar.' }
    return
  }
  flash.value = r.kind === 'drawerGone' ? 'Este cajón ya no existe' : fallback
  emit('close')
}

async function run(action: () => Promise<unknown>, done?: () => void) {
  error.value = null
  notice.value = ''
  busy.value = true
  try {
    await action()
    done ? done() : emit('close')
  }
  catch (e) {
    const err = e as Error & { status?: number }
    if (err.status === 404) onNotFound(err.message)
    else {
      error.value = { message: err.message, status: err.status }
      if (err.status === 401) fetchSession()
    }
  }
  finally {
    busy.value = false
  }
}

function validated() {
  const result = validateForm(form)
  if ('error' in result) {
    error.value = { message: result.error }
    mode.value = 'edit'
    return null
  }
  return result.data
}

function save(confirmedZero = false) {
  const data = validated()
  if (!data) return
  if (data.quantity === 0 && !confirmedZero) {
    error.value = null
    mode.value = 'zero'
    return
  }
  mode.value = 'edit'
  run(() => (props.product ? send('PATCH', `/api/products/${props.product.id}`, data) : send('POST', '/api/products', data)))
}

function copy() {
  const data = validated()
  if (data) run(() => send('POST', '/api/products', data), () => { notice.value = 'Copia creada' })
}
function remove() {
  mode.value = 'edit'
  run(() => send('DELETE', `/api/products/${props.product!.id}`))
}
function move(drawerId: string) {
  mode.value = 'edit'
  const data = validated()
  if (data) run(() => send('PATCH', `/api/products/${props.product!.id}`, { ...data, drawerId }))
}

onMounted(() => {
  if (window.matchMedia('(pointer: fine)').matches) qtyInput.value?.querySelector('input')?.focus()
})
</script>

<template>
  <div class="sticky top-0 z-10 bg-surface border-b border-line">
  <div class="flex justify-center pt-2 sm:hidden" aria-hidden="true"><span class="h-1 w-10 rounded-full bg-line-strong" /></div>
  <header class="flex items-start gap-3 px-4 sm:px-6 pt-3 sm:pt-5 pb-3">
    <span class="mt-1.5 size-4 rounded-[4px] shrink-0 bg-sunken" :style="{ background: main?.color, boxShadow: 'inset 0 0 0 1px rgb(15 23 32 / .16)' }" aria-hidden="true" />
    <div class="min-w-0 flex-1">
      <h2 class="text-xl font-semibold leading-7">{{ form.name.trim() || 'Producto nuevo' }}</h2>
      <p class="text-sm text-ink-muted">{{ location }}</p>
    </div>
    <button type="button" class="icon-btn -mr-2 -mt-1" aria-label="Cerrar" @click="emit('cancel')">
      <X class="size-6 shrink-0" :stroke-width="1.75" aria-hidden="true" />
    </button>
  </header>
  </div>

  <div class="px-4 sm:px-6 pb-4 space-y-6">
    <div ref="qtyInput">
      <QuantityField v-model:quantity="form.quantity" v-model:unit="form.unit" />
    </div>
    <div>
      <label class="label" for="ed-name">Nombre</label>
      <input id="ed-name" v-model="nameInput" class="field" maxlength="120" autocomplete="off">
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div>
        <label class="label" for="ed-frozen">Congelado el</label>
        <input id="ed-frozen" type="date" class="field tabular-nums" :value="form.frozenAt ?? ''" @change="setFrozenAt(($event.target as HTMLInputElement).value)">
      </div>
      <div>
        <label class="label flex items-center gap-2" for="ed-expires">Caduca el
          <span v-if="status === 'expired'" class="badge badge-expired">Caducado</span>
          <span v-else-if="status === 'soon'" class="badge badge-soon">Pronto</span>
        </label>
        <input id="ed-expires" type="date" class="field tabular-nums" :value="form.expiresAt ?? ''" @change="form.expiresAt = ($event.target as HTMLInputElement).value || null">
      </div>
    </div>
    <fieldset>
      <legend class="label">Categorías</legend>
      <CategoryPicker :model-value="form.categoryIds" :categories="categories" @toggle="Object.assign(form, toggleColored(form, $event, categories))" />
      <div v-if="own.length > 1" role="radiogroup" aria-label="Color del producto" class="mt-3 flex flex-wrap items-center gap-2">
        <span class="w-full text-sm text-ink-muted">Color del producto:</span>
        <button v-for="c in own" :key="c.id" type="button" role="radio" :aria-checked="main?.id === c.id" :class="main?.id === c.id ? 'chip font-semibold' : 'fchip rounded-chip! h-tap'" :style="main?.id === c.id ? { '--chip-bg': c.color, '--chip-fg': textColorFor(c.color) } : undefined" @click="form.colorCategoryId = c.id">
          <Check v-if="main?.id === c.id" class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
          <span v-else class="swatch" :style="{ background: c.color }" />{{ c.name }}
        </button>
      </div>
      <p v-else-if="main" class="mt-2 text-sm text-ink-muted">El color del producto es el de <span class="font-medium text-ink">{{ main.name }}</span>.</p>
    </fieldset>
    <div>
      <label class="label" for="ed-desc">Descripción</label>
      <textarea id="ed-desc" rows="2" class="field h-auto py-3 resize-none" maxlength="2000" placeholder="Formato, paquetes, para qué es…" :value="form.description ?? ''" @input="form.description = ($event.target as HTMLTextAreaElement).value || null" />
    </div>
  </div>

  <footer class="sticky bottom-0 bg-surface border-t border-line px-4 sm:px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
    <p v-if="error" class="mb-2 text-sm font-medium text-danger" role="alert">
      {{ error.message }}
      <NuxtLink v-if="error.status === 401" to="/login" target="_blank" rel="noopener" class="inline-flex items-center min-h-tap px-2 underline">Entrar (se abre en otra pestaña)</NuxtLink>
    </p>
    <p v-else-if="notice" class="mb-2 text-sm font-medium text-ink" role="status">{{ notice }}</p>

    <template v-if="mode === 'zero'">
      <p class="mb-2 font-medium">{{ product ? 'La cantidad es 0. ¿Eliminar el producto?' : 'La cantidad es 0. ¿Guardar así?' }}</p>
      <div class="grid gap-2" :class="product ? 'grid-cols-2' : 'grid-cols-1'">
        <button v-if="product" type="button" class="act text-danger" :disabled="busy" @click="remove">Eliminar</button>
        <button type="button" class="act" :disabled="busy" @click="save(true)">Guardar con 0</button>
      </div>
      <button type="button" class="act w-full mt-2" @click="mode = 'edit'">Volver</button>
    </template>
    <template v-else-if="mode === 'delete'">
      <p class="mb-2 font-medium">¿Eliminar {{ product?.name }}?</p>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" class="act text-danger" :disabled="busy" @click="remove">Eliminar</button>
        <button type="button" class="act" @click="mode = 'edit'">Cancelar</button>
      </div>
    </template>
    <DrawerPicker v-else-if="mode === 'move' && inventory" :inventory="inventory" :current="form.drawerId" @pick="move" @back="mode = 'edit'" />
    <template v-else>
      <button type="button" class="primary-btn" :disabled="busy" @click="save()">Guardar</button>
      <div v-if="product" class="mt-2 grid grid-cols-3 gap-2">
        <button type="button" class="act" :disabled="busy" @click="copy"><Copy class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />Crear una copia</button>
        <button type="button" class="act" :disabled="busy" @click="mode = 'move'"><ArrowLeftRight class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />Mover</button>
        <button type="button" class="act text-danger" :disabled="busy" @click="mode = 'delete'"><Trash2 class="size-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />Eliminar</button>
      </div>
    </template>
  </footer>
</template>
