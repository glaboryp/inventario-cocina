import { drawerInput } from '../../../shared/schemas'
import { createDrawer } from '../../repo/drawers'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, drawerInput.parse)
  const row = await createDrawer(useDb(), input)
  setResponseStatus(event, 201)
  return row
})
