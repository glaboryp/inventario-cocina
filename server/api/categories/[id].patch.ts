import { categoryInput } from '../../../shared/schemas'
import { updateCategory } from '../../repo/categories'

export default defineEventHandler(async (event) => {
  const id = routeId(event)
  const patch = await readValidatedBody(event, categoryInput.parse)
  return orFound(await updateCategory(useDb(), id, patch))
})
