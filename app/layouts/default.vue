<script setup lang="ts">
import { Hourglass, Search } from 'lucide-vue-next'

const { loggedIn, clear } = useUserSession()
const { inventory } = useInventory()
const expiredCount = computed(() => {
  const today = todayLocal()
  return inventory.value?.products.filter(p => expiryStatus(p.expiresAt, today) === 'expired').length ?? 0
})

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
        <NuxtLink to="/" class="flex items-center gap-2 px-2 h-tap rounded-control text-ink">
          <svg class="size-7 shrink-0" viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="2.5" width="22" height="23" rx="4" fill="none" stroke="currentColor" stroke-width="2" /><path d="M3 10.5h22M3 18h22" stroke="currentColor" stroke-width="2" /><path d="M11 6.5h6M11 14.25h6M11 21.75h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          <span class="text-lg font-semibold tracking-tight">Congeladores</span>
        </NuxtLink>
        <span class="flex-1" />
        <NuxtLink to="/" class="nav-link hidden md:inline-flex" exact-active-class="nav-link-active">Inventario</NuxtLink>
        <NuxtLink to="/caduca" class="nav-link" active-class="nav-link-active" :aria-label="`Caduca pronto, ${expiredCount} caducados`">
          <Hourglass class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
          <span class="hidden md:inline">Caduca pronto</span>
          <span v-if="expiredCount" class="count">{{ expiredCount }}</span>
        </NuxtLink>
        <NuxtLink to="/buscar" class="nav-link" active-class="nav-link-active" aria-label="Buscar">
          <Search class="size-5 shrink-0" :stroke-width="1.75" aria-hidden="true" />
          <span class="hidden md:inline">Buscar</span>
        </NuxtLink>
        <NuxtLink v-if="loggedIn" to="/ajustes" class="nav-link" active-class="nav-link-active">Ajustes</NuxtLink>
        <button v-if="loggedIn" type="button" class="nav-link" @click="logout">Salir</button>
        <NuxtLink v-else to="/login" class="nav-link" active-class="nav-link-active">Entrar</NuxtLink>
      </div>
    </header>
    <main>
      <slot />
    </main>
  </div>
</template>
