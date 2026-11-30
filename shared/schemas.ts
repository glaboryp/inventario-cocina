import { z } from 'zod'

const uuid = z.string().uuid()
const name = z.string().trim().min(1).max(120)
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const productBase = z.object({
  drawerId: uuid,
  name,
  quantity: z.number().min(0).nullable(),
  unit: z.enum(['unidades', 'g', 'porciones', 'litros']).nullable(),
  frozenAt: date.nullable(),
  expiresAt: date.nullable(),
  description: z.string().max(2000).nullable(),
  categoryIds: z.array(uuid).max(10),
})

const quantityUnit = (v: { quantity?: number | null, unit?: string | null }, ctx: z.RefinementCtx) => {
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
export const orderInput = z.object({ ids: z.array(uuid) })
export const drawerOrderInput = orderInput.extend({ freezerId: uuid })
