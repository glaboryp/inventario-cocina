import { deleteFreezer } from '../../repo/freezers'

export default defineEventHandler(async (event) => {
  orFound(await deleteFreezer(useDb(), routeId(event)))
  setResponseStatus(event, 204)
  return null
})
