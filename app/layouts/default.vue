<script setup lang="ts">
import { Hourglass, LogOut, Search, Settings } from 'lucide-vue-next'

const { loggedIn, clear } = useUserSession()
const { inventory, refresh } = useInventory()
const today = useToday()
const flash = useState<string>('flash', () => '')
watch(flash, (v) => { if (v) setTimeout(() => { flash.value = '' }, 4000) })
const expiringCount = computed(() =>
  inventory.value && today.value ? expiringProducts(inventory.value, today.value).length : 0,
)

function onVisible() {
  if (document.visibilityState === 'visible') refresh()
}
onMounted(() => document.addEventListener('visibilitychange', onVisible))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisible))

async function logout() {
  await clear()
  await navigateTo('/')
}
</script>

<template>
  <div class="min-h-screen">
    <NuxtRouteAnnouncer />
    <header class="bg-surface border-b border-line">
      <div class="mx-auto max-w-screen-xl flex items-center gap-1 px-2 sm:px-4 h-14">
        <NuxtLink to="/" class="flex min-w-0 items-center gap-2 px-2 h-tap rounded-control text-ink" aria-label="Congeladores">
          <svg class="size-7 shrink-0" viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="2.5" width="22" height="23" rx="4" fill="none" stroke="currentColor" stroke-width="2" /><path d="M3 10.5h22M3 18h22" stroke="currentColor" stroke-width="2" /><path d="M11 6.5h6M11 14.25h6M11 21.75h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          <span class="truncate text-lg font-semibold tracking-tight max-[339px]:hidden">Congeladores</span>
        </NuxtLink>
        <span class="flex-1" />
        <NuxtLink to="/" class="nav-link hidden md:inline-flex" exact-active-class="nav-link-active">Inventario</NuxtLink>
        <NuxtLink to="/caduca" class="nav-link" active-class="nav-link-active" :aria-label="`Caduca pronto, ${expiringCount} productos`">
          <Hourglass class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
          <span class="hidden md:inline">Caduca pronto</span>
          <span v-if="expiringCount" class="count">{{ expiringCount }}</span>
        </NuxtLink>
        <NuxtLink to="/buscar" class="nav-link" active-class="nav-link-active" aria-label="Buscar">
          <Search class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
          <span class="hidden md:inline">Buscar</span>
        </NuxtLink>
        <NuxtLink v-if="loggedIn" to="/ajustes" class="nav-link" active-class="nav-link-active" aria-label="Ajustes">
          <Settings class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
          <span class="hidden md:inline">Ajustes</span>
        </NuxtLink>
        <button v-if="loggedIn" type="button" class="nav-link" aria-label="Salir" @click="logout">
          <LogOut class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
          <span class="hidden md:inline">Salir</span>
        </button>
        <NuxtLink v-else to="/login" class="nav-link" active-class="nav-link-active">Entrar</NuxtLink>
      </div>
    </header>
    <p v-if="flash" class="fixed inset-x-4 bottom-4 z-10 mx-auto max-w-sm rounded-control bg-ink px-4 py-3 text-center text-white shadow-pop" role="status">{{ flash }}</p>
    <main>
      <slot />
    </main>
  </div>
</template>
