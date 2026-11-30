export type Unit = 'unidades' | 'g' | 'porciones' | 'litros'
export interface Freezer { id: string; name: string; position: number }
export interface Drawer { id: string; freezerId: string; name: string; position: number }
export interface Category { id: string; name: string; color: string; parentId: string | null; position: number }
export interface Product { id: string; drawerId: string; name: string; quantity: number | null; unit: Unit | null; frozenAt: string | null; expiresAt: string | null; description: string | null; categoryIds: string[]; colorCategoryId: string | null }
export interface Inventory { freezers: Freezer[]; drawers: Drawer[]; categories: Category[]; products: Product[] }
