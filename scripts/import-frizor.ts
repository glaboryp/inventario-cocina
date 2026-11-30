import { readFileSync } from 'node:fs'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../server/db/schema'
import type { Db } from '../server/utils/db'
import { mapFrizorExport } from '../server/import/frizor'
import { writeImport } from '../server/import/write'

try { process.loadEnvFile() } catch {}

const file = process.argv[2]
if (!file) {
  console.error('Uso: pnpm import:frizor <ruta-al-export.json>')
  process.exit(1)
}
const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL no está definida')
  process.exit(1)
}

const client = postgres(url, { prepare: false })
try {
  const plan = mapFrizorExport(JSON.parse(readFileSync(file, 'utf8')), {
    merge: [{ name: 'Cocina', from: ['Congelador Cocina', 'COCINA'] }],
  })
  await writeImport(drizzle(client, { schema }) as unknown as Db, plan)
  for (const f of plan.freezers) {
    const ds = plan.drawers.filter(d => d.freezerId === f.id)
    const ps = plan.products.filter(p => ds.some(d => d.id === p.drawerId))
    console.log(`${f.name}: ${ds.length} cajones, ${ps.length} productos`)
  }
  console.log(`Total: ${plan.drawers.length} cajones, ${plan.categories.length} categorías, ${plan.products.length} productos`)
} finally {
  await client.end()
}
