import { productInput } from '../../../shared/schemas'
import { createProduct } from '../../repo/products'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, productInput.parse)
  const row = await mapDbErrors(createProduct(useDb(), input))
  setResponseStatus(event, 201)
  return row
})
