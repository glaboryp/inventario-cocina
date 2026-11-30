import { z } from 'zod'

export function routeId(event: Parameters<typeof getRouterParam>[0]): string {
  const id = getRouterParam(event, 'id')
  if (!z.guid().safeParse(id).success) throw createError({ statusCode: 404 })
  return id!
}

export function orFound<T>(value: T | null | false): T {
  if (value === null || value === false) throw createError({ statusCode: 404 })
  return value
}
