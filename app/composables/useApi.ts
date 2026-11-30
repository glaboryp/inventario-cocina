export function useApi() {
  const { refresh } = useInventory()

  async function send<T = unknown>(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', url: string, body?: object, gone?: string): Promise<T> {
    try {
      const result = await $fetch<T>(url, { method, body })
      await refresh()
      return result
    }
    catch (e) {
      const status = (e as { statusCode?: number; status?: number }).statusCode ?? (e as { status?: number }).status
      if (status === 404) await refresh()
      throw Object.assign(new Error(apiErrorMessage(status, gone)), { status })
    }
  }

  return { send }
}
