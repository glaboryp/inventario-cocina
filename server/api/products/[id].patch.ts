import { productPatch } from '../../../shared/schemas'
import { updateProduct } from '../../repo/products'

export default defineEventHandler(async (event) => {
  const id = routeId(event)
  const patch = await readValidatedBody(event, productPatch.parse)
  return orFound(await mapDbErrors(updateProduct(useDb(), id, patch)))
})
