import { z } from 'zod'
import { InvalidParent } from '../repo/categories'

export function routeId(event: Parameters<typeof getRouterParam>[0]): string {
  const id = getRouterParam(event, 'id')
  if (!z.uuid().safeParse(id).success) throw createError({ statusCode: 404 })
  return id!
}

export function orFound<T>(value: T | null | false): T {
  if (value === null || value === false) throw createError({ statusCode: 404 })
  return value
}

export const isForeignKeyViolation = (e: unknown) =>
  [e, (e as { cause?: unknown })?.cause].some(x => (x as { code?: string } | undefined)?.code === '23503')

export async function mapDbErrors<T>(run: Promise<T>): Promise<T> {
  try {
    return await run
  } catch (e) {
    if (isForeignKeyViolation(e)) throw createError({ statusCode: 404 })
    if (e instanceof InvalidParent) throw createError({ statusCode: 400, statusMessage: e.message })
    throw e
  }
}
