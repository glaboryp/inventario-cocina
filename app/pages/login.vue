<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next'

const { fetch: fetchSession } = useUserSession()
const router = useRouter()
const password = ref('')
const error = ref('')
const pending = ref(false)
const visible = ref(false)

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
      <div class="relative">
        <input id="password" v-model="password" :type="visible ? 'text' : 'password'" class="field pr-14" autocomplete="current-password" autocapitalize="off" spellcheck="false" required autofocus>
        <button type="button" class="absolute inset-y-0 right-0 inline-flex w-tap-lg items-center justify-center text-ink-muted hover:text-ink" :aria-label="visible ? 'Ocultar contraseña' : 'Mostrar contraseña'" :aria-pressed="visible" @click="visible = !visible">
          <component :is="visible ? EyeOff : Eye" class="size-5" aria-hidden="true" />
        </button>
      </div>
      <p v-if="error" class="mt-2 text-sm font-medium text-danger" role="alert">{{ error }}</p>
      <button type="submit" class="primary-btn mt-4" :disabled="pending">Entrar</button>
    </form>
  </div>
</template>
