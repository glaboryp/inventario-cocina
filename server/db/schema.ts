import { pgTable, pgEnum, uuid, text, integer, doublePrecision, date, timestamp, primaryKey, type AnyPgColumn } from 'drizzle-orm/pg-core'

export const unitEnum = pgEnum('unit', ['unidades', 'g', 'porciones', 'litros'])

export const freezers = pgTable('freezers', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  position: integer().notNull().default(0),
})

export const drawers = pgTable('drawers', {
  id: uuid().primaryKey().defaultRandom(),
  freezerId: uuid('freezer_id').notNull().references(() => freezers.id, { onDelete: 'cascade' }),
  name: text().notNull(),
  position: integer().notNull().default(0),
})

export const categories = pgTable('categories', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  color: text().notNull(),
  parentId: uuid('parent_id').references((): AnyPgColumn => categories.id, { onDelete: 'cascade' }),
  position: integer().notNull().default(0),
})

export const products = pgTable('products', {
  id: uuid().primaryKey().defaultRandom(),
  drawerId: uuid('drawer_id').notNull().references(() => drawers.id, { onDelete: 'cascade' }),
  name: text().notNull(),
  quantity: doublePrecision(),
  unit: unitEnum(),
  frozenAt: date('frozen_at', { mode: 'string' }),
  expiresAt: date('expires_at', { mode: 'string' }),
  description: text(),
  colorCategoryId: uuid('color_category_id').references(() => categories.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const productCategories = pgTable('product_categories', {
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
}, t => [primaryKey({ columns: [t.productId, t.categoryId] })])
