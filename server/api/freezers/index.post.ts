import { freezerInput } from '../../../shared/schemas'
import { createFreezer } from '../../repo/freezers'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, freezerInput.parse)
  const row = await mapDbErrors(createFreezer(useDb(), input))
  setResponseStatus(event, 201)
  return row
})
