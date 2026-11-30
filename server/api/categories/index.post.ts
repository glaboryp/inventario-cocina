import { categoryInput } from '../../../shared/schemas'
import { createCategory } from '../../repo/categories'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, categoryInput.parse)
  const row = await mapDbErrors(createCategory(useDb(), input))
  setResponseStatus(event, 201)
  return row
})
