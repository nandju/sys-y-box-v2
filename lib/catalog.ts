/** Types et calculs du catalogue, utilisés par le serveur et le navigateur. */

export interface Category {
  id: string
  name: string
}

/** Prix éclair, avec ses dates en millisecondes. */
export interface FlashPrice {
  price: number
  startsAt: number
  endsAt: number
}

export interface CatalogProduct {
  id: string
  name: string
  tagline: string
  description: string
  price: number
  originalPrice: number | null
  images: string[]
  sizes: string[]
  badge: string
  categoryId: string
  /** null = stock non suivi */
  stock: number | null
  flashes: FlashPrice[]
}

/** Produit avec son prix du moment. */
export interface Product extends CatalogProduct {
  image: string
  currentPrice: number
  /** Ancien prix à barrer, ou null */
  oldPrice: number | null
  /** Fin de la vente éclair en cours, ou null */
  flashEndsAt: number | null
  soldOut: boolean
}

export interface ProductDetails {
  details: string
  howToUse: string
  ingredients: string
  delivery: string
}

export interface Popup {
  id: string
  title: string
  message: string
  image: string
  buttonLabel: string
  buttonUrl: string
  promoCode: string
  startsAt: number | null
  endsAt: number | null
}

export interface Catalog {
  /** Heure du serveur au moment de la lecture */
  now: number
  products: CatalogProduct[]
  categories: Category[]
  popups: Popup[]
}

export const PLACEHOLDER_IMAGE = "/placeholder.jpg"

export function priceProduct(product: CatalogProduct, now: number): Product {
  const flash = product.flashes
    .filter((f) => f.startsAt <= now && f.endsAt > now && f.price < product.price)
    .sort((a, b) => a.price - b.price)[0]
  return {
    ...product,
    image: product.images[0] ?? PLACEHOLDER_IMAGE,
    currentPrice: flash?.price ?? product.price,
    oldPrice: product.originalPrice ?? (flash ? product.price : null),
    flashEndsAt: flash?.endsAt ?? null,
    soldOut: product.stock === 0,
  }
}

export const discountPercent = (product: Product) =>
  product.oldPrice ? Math.round((1 - product.currentPrice / product.oldPrice) * 100) : 0

export const isVisibleAt = (item: { startsAt: number | null; endsAt: number | null }, now: number) =>
  (item.startsAt ?? 0) <= now && (item.endsAt ?? Infinity) > now
