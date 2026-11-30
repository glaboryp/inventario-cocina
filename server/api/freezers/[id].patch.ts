import { freezerInput } from '../../../shared/schemas'
import { updateFreezer } from '../../repo/freezers'

export default defineEventHandler(async (event) => {
  const id = routeId(event)
  const patch = await readValidatedBody(event, freezerInput.parse)
  return orFound(await mapDbErrors(updateFreezer(useDb(), id, patch)))
})
