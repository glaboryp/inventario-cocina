import { decodeHTML } from 'entities'
import type { Category, Drawer, Freezer, Product, Unit } from '../../shared/types'
import { defaultExpiry } from '../../shared/utils/expiry'

export interface ImportPlan { freezers: Freezer[]; drawers: Drawer[]; categories: Category[]; products: Product[] }
export interface ImportOptions { merge: { name: string; from: string[] }[] }

const clean = (s: unknown) => decodeHTML(String(s ?? '')).trim()
const sentenceCase = (s: string) => { const l = s.toLocaleLowerCase('es'); return l.charAt(0).toLocaleUpperCase('es') + l.slice(1) }
const drawerName = (s: string) => sentenceCase(s.replace(/^#\d+\s*/, ''))
const values = (o: unknown): any[] => (o && typeof o === 'object' ? Object.values(o) : [])

function quantity(p: any): Pick<Product, 'quantity' | 'unit'> {
  const fields: [string, Unit][] = [['nb', 'unidades'], ['poids', 'g'], ['nbportions', 'porciones']]
  for (const [key, unit] of fields) if (p[key] != null) return { quantity: Number(p[key]), unit }
  return { quantity: null, unit: null }
}

export function mapFrizorExport(json: any, options: ImportOptions): ImportPlan {
  const plan: ImportPlan = { freezers: [], drawers: [], categories: [], products: [] }

  const rawCats = values(json.cat).sort((a, b) => a.idcategorie - b.idcategorie)
  const catIds = new Map<string, string>(rawCats.map(c => [String(c.idcategorie), crypto.randomUUID()]))
  const siblings = new Map<string, number>()
  for (const c of rawCats) {
    const parent = c.idcatparent == null ? null : String(c.idcatparent)
    const key = parent ?? ''
    const position = siblings.get(key) ?? 0
    siblings.set(key, position + 1)
    plan.categories.push({
      id: catIds.get(String(c.idcategorie))!,
      name: clean(c.libelle),
      color: String(c.couleur_b).toLowerCase(),
      parentId: parent === null ? null : catIds.get(parent) ?? null,
      position,
    })
  }

  const freezerNames = new Set(values(json.frizors).map(f => clean(f.nom)))
  for (const name of options.merge.flatMap(m => m.from)) {
    if (!freezerNames.has(name)) throw new Error(`Congelador no encontrado: ${name}`)
  }

  const groups: { name: string; sources: any[] }[] = []
  const merged = new Map<string, { name: string; sources: any[] }>()
  for (const f of values(json.frizors)) {
    const name = clean(f.nom)
    const rule = options.merge.find(m => m.from.includes(name))
    if (!rule) { groups.push({ name, sources: [f] }); continue }
    let g = merged.get(rule.name)
    if (!g) { g = { name: rule.name, sources: [] }; merged.set(rule.name, g); groups.push(g) }
    g.sources.push(f)
  }

  groups.forEach((g, position) => {
    const freezer: Freezer = { id: crypto.randomUUID(), name: sentenceCase(g.name), position }
    plan.freezers.push(freezer)
    let drawerPosition = 0
    const freezerDrawers: Drawer[] = []
    for (const src of g.sources) {
      for (const d of values(src.tiroirs)) {
        const raw = clean(d.nom)
        const products = values(d.contenu)
        if (!products.length && /^#\d+$/.test(raw)) continue
        const drawer: Drawer = { id: crypto.randomUUID(), freezerId: freezer.id, name: drawerName(raw), position: drawerPosition++ }
        plan.drawers.push(drawer)
        freezerDrawers.push(drawer)
        for (const p of products) {
          const frozenAt: string | null = p.datec ?? null
          const ids = [...new Set<string>([...(p.cat1 ?? []), ...(p.cat2 ?? [])].map(String))]
          plan.products.push({
            id: crypto.randomUUID(),
            drawerId: drawer.id,
            name: clean(p.libelle),
            ...quantity(p),
            frozenAt,
            expiresAt: p.dlc ?? (frozenAt ? defaultExpiry(frozenAt) : null),
            description: clean(p.description) || null,
            colorCategoryId: null,
            categoryIds: ids.map(id => catIds.get(id)).filter((id): id is string => !!id),
          })
        }
      }
    }
    const counts = Map.groupBy(freezerDrawers, d => d.name)
    for (const same of counts.values()) if (same.length > 1) same.forEach((d, i) => { d.name = `${d.name} ${i + 1}` })
  })
  return plan
}
