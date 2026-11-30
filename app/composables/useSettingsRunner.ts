export function useSettingsRunner() {
  const { send } = useApi()
  const { fetch: fetchSession } = useUserSession()
  const error = ref('')
  const expired = ref(false)
  const order = reactive<Record<string, string[]>>({})
  const busy = reactive<Record<string, boolean>>({})

  async function run(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', url: string, body?: object): Promise<boolean> {
    error.value = ''
    expired.value = false
    try {
      await send(method, url, body, 'Ya no existe: se ha actualizado la lista.')
      return true
    }
    catch (e) {
      const { message, status } = e as Error & { status?: number }
      error.value = status === 400 ? 'Una categoría con subcategorías no puede ser subcategoría de otra.' : message
      if (status === 401) {
        expired.value = true
        fetchSession()
      }
      return false
    }
  }

  async function reorder(key: string, url: string, ids: string[], extra: object = {}) {
    order[key] = ids
    busy[key] = true
    await run('PUT', url, { ...extra, ids })
    delete order[key]
    delete busy[key]
  }

  return { run, reorder, order, busy, error, expired }
}
