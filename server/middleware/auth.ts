export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname
  if (!path.startsWith('/api/') || event.method === 'GET') return
  if (path === '/api/login' || path.startsWith('/api/_auth/')) return
  await requireUserSession(event)
})
