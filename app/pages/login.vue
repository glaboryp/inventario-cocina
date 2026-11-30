<script setup lang="ts">
const { fetch: fetchSession } = useUserSession()
const router = useRouter()
const password = ref('')
const error = ref('')
const pending = ref(false)

async function submit() {
  error.value = ''
  pending.value = true
  try {
    await $fetch('/api/login', { method: 'POST', body: { password: password.value } })
    await fetchSession()
    const back = router.options.history.state.back as string | null
    await navigateTo(back && back !== '/login' ? back : '/')
  }
  catch (e) {
    const status = (e as { statusCode?: number }).statusCode
    error.value = status === 401 ? 'Contraseña incorrecta' : 'No se ha podido entrar. Revisa la conexión.'
  }
  finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-sm px-4 pt-10 pb-12">
    <h1 class="text-2xl font-semibold tracking-tight">Entrar</h1>
    <form class="mt-6" @submit.prevent="submit">
      <label class="label" for="password">Contraseña</label>
      <input id="password" v-model="password" type="password" class="field" autocomplete="current-password" required autofocus>
      <p v-if="error" class="mt-2 text-sm font-medium text-danger" role="alert">{{ error }}</p>
      <button type="submit" class="primary-btn mt-4" :disabled="pending">Entrar</button>
    </form>
  </div>
</template>
