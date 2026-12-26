import type { Category, Product } from "@/lib/catalog"

/** "Élégance" et "elegance" donnent le même résultat. */
const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

/** Tous les mots doivent être présents. Les produits dont le nom correspond passent en premier. */
export function searchProducts(products: Product[], categories: Category[], query: string): Product[] {
  const words = normalize(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  if (words.length === 0) return products

  const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
  const inName: Product[] = []
  const elsewhere: Product[] = []
  for (const product of products) {
    const name = normalize(product.name)
    const all = normalize(
      [product.name, product.tagline, product.description, categoryNames.get(product.categoryId)].join(" "),
    )
    if (words.every((word) => name.includes(word))) inName.push(product)
    else if (words.every((word) => all.includes(word))) elsewhere.push(product)
  }
  return [...inName, ...elsewhere]
}

export const categoryUrl = (id: string) => `/shop?category=${encodeURIComponent(id)}`
export const PROMOS_URL = "/shop?category=promos"
