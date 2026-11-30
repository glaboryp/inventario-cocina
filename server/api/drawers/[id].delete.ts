import { deleteDrawer } from '../../repo/drawers'

export default defineEventHandler(async (event) => {
  orFound(await deleteDrawer(useDb(), routeId(event)))
  setResponseStatus(event, 204)
  return null
})
