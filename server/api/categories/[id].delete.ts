import { deleteCategory } from '../../repo/categories'

export default defineEventHandler(async (event) => {
  orFound(await deleteCategory(useDb(), routeId(event)))
  setResponseStatus(event, 204)
  return null
})
