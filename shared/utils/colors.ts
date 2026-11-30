import type { Category } from '../types'

export function flattenCategories(categories: Category[]): Category[] {
  const byPosition = (a: Category, b: Category) => a.position - b.position
  return categories
    .filter(c => c.parentId === null)
    .sort(byPosition)
    .flatMap(root => [root, ...categories.filter(c => c.parentId === root.id).sort(byPosition)])
}

export function displayCategory(categoryIds: string[], categories: Category[]): Category | null {
  const own = flattenCategories(categories).filter(c => categoryIds.includes(c.id))
  return own.findLast(c => c.parentId !== null) ?? own.at(-1) ?? null
}

export function textColorFor(bg: string): '#000000' | '#ffffff' {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(bg.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? '#000000' : '#ffffff'
}
