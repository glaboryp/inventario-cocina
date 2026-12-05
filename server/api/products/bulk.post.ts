import { bulkInput } from '../../../shared/schemas'
import { copyProducts, deleteProducts, moveProducts } from '../../repo/products'

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, bulkInput.parse)
  const db = useDb()
  const run = body.action === 'delete'
    ? deleteProducts(db, body.ids)
    : body.action === 'move'
      ? moveProducts(db, body.ids, body.drawerId)
      : copyProducts(db, body.ids)
  orFound(await mapDbErrors(run))
  setResponseStatus(event, 204)
  return null
})
