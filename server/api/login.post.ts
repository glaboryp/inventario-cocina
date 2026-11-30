import { createHash, timingSafeEqual } from 'node:crypto'

const sha = (s: string) => createHash('sha256').update(s).digest()

export default defineEventHandler(async (event) => {
  const { password } = await readBody<{ password?: unknown }>(event) ?? {}
  const expected = useRuntimeConfig(event).adminPassword
  const ok = typeof password === 'string' && expected !== '' && timingSafeEqual(sha(password), sha(expected))
  if (!ok) {
    await new Promise(resolve => setTimeout(resolve, 1000))
    throw createError({ statusCode: 401, statusMessage: 'Contraseña incorrecta' })
  }
  await setUserSession(event, { user: { role: 'editor' } })
  setResponseStatus(event, 204)
  return null
})
