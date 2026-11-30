import { eq } from 'drizzle-orm'
import { drawerOrderInput } from '../../../shared/schemas'
import { drawers } from '../../db/schema'
import { reorder } from '../../repo/order'

export default defineEventHandler(async (event) => {
  const { ids, freezerId } = await readValidatedBody(event, drawerOrderInput.parse)
  await reorder(useDb(), 'drawers', ids, eq(drawers.freezerId, freezerId))
  setResponseStatus(event, 204)
  return null
})
