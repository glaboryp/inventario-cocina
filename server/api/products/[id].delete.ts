import { deleteProduct } from '../../repo/products'

export default defineEventHandler(async (event) => {
  orFound(await deleteProduct(useDb(), routeId(event)))
  setResponseStatus(event, 204)
  return null
})
