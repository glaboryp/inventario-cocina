import { describe, expect, it } from 'vitest'

process.env.NUXT_ADMIN_PASSWORD = 'test-pass'
process.env.NUXT_APP_SECRET = 'x'.repeat(40)

const { setup, fetch } = await import('@nuxt/test-utils/e2e')
await setup({ server: true })

const send = (method: string, path: string, init: RequestInit = {}) =>
  fetch(path, { method, headers: { 'content-type': 'application/json', ...init.headers }, body: init.body ?? (method === 'GET' ? undefined : '{}') })

describe('auth', () => {
  it.each([
    ['POST', '/api/products'],
    ['PATCH', '/api/products/x'],
    ['DELETE', '/api/products/x'],
    ['POST', '/api/products/bulk'],
    ['POST', '/api/freezers'],
    ['POST', '/api/drawers'],
    ['POST', '/api/categories'],
    ['PUT', '/api/drawers/order'],
  ])('%s %s sin sesión → 401', async (method, path) => {
    expect((await send(method, path)).status).toBe(401)
  })

  it('contraseña incorrecta → 401', async () => {
    expect((await send('POST', '/api/login', { body: JSON.stringify({ password: 'mal' }) })).status).toBe(401)
  })

  it('contraseña correcta → 204 y la cookie pasa el guard', async () => {
    const res = await send('POST', '/api/login', { body: JSON.stringify({ password: 'test-pass' }) })
    expect(res.status).toBe(204)
    const setCookie = res.headers.get('set-cookie')!
    expect(setCookie).toContain('Max-Age=31536000')
    const cookie = setCookie.split(';')[0]
    expect((await send('POST', '/api/products', { headers: { cookie } })).status).toBe(400)
  })
})
