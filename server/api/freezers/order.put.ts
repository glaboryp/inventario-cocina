import { orderInput } from '../../../shared/schemas'
import { reorder } from '../../repo/order'

export default defineEventHandler(async (event) => {
  const { ids } = await readValidatedBody(event, orderInput.parse)
  await reorder(useDb(), 'freezers', ids)
  setResponseStatus(event, 204)
  return null
})
