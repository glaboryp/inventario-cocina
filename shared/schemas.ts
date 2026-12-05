import { z } from 'zod'

const uuid = z.uuid()
const name = z.string().trim().min(1).max(120)
const date = z.iso.date()

const productBase = z.object({
  drawerId: uuid,
  name,
  quantity: z.number().min(0).nullable(),
  unit: z.enum(['unidades', 'g', 'porciones', 'litros']).nullable(),
  frozenAt: date.nullable(),
  expiresAt: date.nullable(),
  description: z.string().max(2000).nullable(),
  categoryIds: z.array(uuid).max(10),
  colorCategoryId: uuid.nullable(),
})

const quantityUnit = (v: { quantity?: number | null, unit?: string | null, categoryIds?: string[], colorCategoryId?: string | null }, ctx: z.RefinementCtx) => {
  if (v.colorCategoryId && v.categoryIds && !v.categoryIds.includes(v.colorCategoryId)) ctx.addIssue({ code: 'custom', path: ['colorCategoryId'], message: 'El color debe ser de una categoría del producto' })
  if (v.quantity === undefined || v.unit === undefined || v.quantity === null) return
  if (v.unit === null) ctx.addIssue({ code: 'custom', path: ['unit'], message: 'La unidad es obligatoria si hay cantidad' })
  else if (v.unit !== 'litros' && !Number.isInteger(v.quantity)) ctx.addIssue({ code: 'custom', path: ['quantity'], message: 'La cantidad debe ser entera' })
}

export const productInput = productBase.superRefine(quantityUnit)
export const productPatch = productBase.partial().superRefine(quantityUnit)
export const freezerInput = z.object({ name })
export const drawerInput = z.object({ freezerId: uuid, name })
export const drawerPatch = z.object({ name: name.optional(), freezerId: uuid.optional() })
export const categoryInput = z.object({ name, color: z.string().regex(/^#[0-9a-f]{6}$/i), parentId: uuid.nullable() })
const bulkIds = z.array(uuid).min(1).max(200).refine(ids => new Set(ids).size === ids.length)
export const bulkInput = z.discriminatedUnion('action', [
  z.object({ action: z.literal('delete'), ids: bulkIds }),
  z.object({ action: z.literal('move'), ids: bulkIds, drawerId: uuid }),
  z.object({ action: z.literal('copy'), ids: bulkIds }),
])
export const orderInput = z.object({ ids: z.array(uuid) })
export const drawerOrderInput = orderInput.extend({ freezerId: uuid })
