import { getInventory } from '../repo/inventory'

export default defineEventHandler(() => getInventory(useDb()))
