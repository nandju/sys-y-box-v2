"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useCatalog } from "@/components/catalog-provider"
import type { Product } from "@/lib/catalog"

const STORAGE_KEY = "sysybox-cart"
export const MAX_QUANTITY = 99

/** Seuls le produit, la taille et la quantité sont mémorisés : le prix vient toujours du catalogue. */
interface CartLine {
  id: string
  size: string
  quantity: number
}

export interface CartItem extends CartLine {
  /** Un même produit en deux tailles fait deux lignes. */
  key: string
  product: Product
}

interface CartContextType {
  items: CartItem[]
  addItem: (product: Product, size?: string, quantity?: number) => void
  removeItem: (key: string) => void
  updateQuantity: (key: string, quantity: number) => void
  clearCart: () => void
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  itemCount: number
  subtotal: number
}

const CartContext = createContext<CartContextType | undefined>(undefined)

const keyOf = (line: Pick<CartLine, "id" | "size">) => `${line.id}|${line.size}`

const clampQuantity = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.floor(quantity) || 1))

/** Quantité maximum qu'un client peut choisir pour un produit. */
export const maxQuantity = (product: Product) => Math.max(1, Math.min(MAX_QUANTITY, product.stock ?? MAX_QUANTITY))

function loadCart(): CartLine[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")
    if (!Array.isArray(saved)) return []
    const lines = new Map<string, CartLine>()
    for (const entry of saved) {
      if (typeof entry?.id !== "string" || typeof entry.size !== "string") continue
      const line = { id: entry.id, size: entry.size, quantity: clampQuantity(Number(entry.quantity)) }
      lines.set(keyOf(line), line)
    }
    return [...lines.values()]
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { getProduct } = useCatalog()
  const [lines, setLines] = useState<CartLine[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setLines(loadCart())
    setIsLoaded(true)
  }, [])

  // On ne sauvegarde qu'après la lecture, sinon le panier serait effacé au chargement.
  useEffect(() => {
    if (!isLoaded) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
    } catch {
      // Navigation privée : le panier reste valable jusqu'à la fermeture de la page.
    }
  }, [lines, isLoaded])

  // Un produit retiré, épuisé ou dont la taille n'existe plus disparaît du panier.
  const items = useMemo(
    () =>
      lines.flatMap((line): CartItem[] => {
        const product = getProduct(line.id)
        if (!product || product.soldOut || !product.sizes.includes(line.size)) return []
        const quantity = Math.min(line.quantity, maxQuantity(product))
        return [{ ...line, quantity, key: keyOf(line), product }]
      }),
    [lines, getProduct],
  )

  const addItem = (product: Product, size = product.sizes[0], quantity = 1) => {
    if (product.soldOut) return
    const line = { id: product.id, size, quantity: clampQuantity(quantity) }
    setLines((current) =>
      current.some((l) => keyOf(l) === keyOf(line))
        ? current.map((l) =>
            keyOf(l) === keyOf(line)
              ? { ...l, quantity: Math.min(clampQuantity(l.quantity + line.quantity), maxQuantity(product)) }
              : l,
          )
        : [...current, line],
    )
    setIsOpen(true)
  }

  const removeItem = (key: string) => setLines((current) => current.filter((l) => keyOf(l) !== key))

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity < 1) return removeItem(key)
    setLines((current) => current.map((l) => (keyOf(l) === key ? { ...l, quantity: clampQuantity(quantity) } : l)))
  }

  const clearCart = () => setLines([])

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.product.currentPrice * item.quantity, 0)

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQuantity, clearCart, isOpen, setIsOpen, itemCount, subtotal }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return context
}
