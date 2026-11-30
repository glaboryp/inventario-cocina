import { drawerPatch } from '../../../shared/schemas'
import { updateDrawer } from '../../repo/drawers'

export default defineEventHandler(async (event) => {
  const id = routeId(event)
  const patch = await readValidatedBody(event, drawerPatch.parse)
  return orFound(await mapDbErrors(updateDrawer(useDb(), id, patch)))
})
