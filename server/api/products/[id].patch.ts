import { productPatch } from '../../../shared/schemas'
import { updateProduct } from '../../repo/products'

export default defineEventHandler(async (event) => {
  const id = routeId(event)
  const patch = await readValidatedBody(event, productPatch.parse)
  return orFound(await updateProduct(useDb(), id, patch))
})
