"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { getProductById, type Product } from "@/lib/products"

const STORAGE_KEY = "sysybox-cart"
export const MAX_QUANTITY = 99

export interface CartItem {
  /** Un même produit en deux tailles fait deux lignes. */
  key: string
  id: string
  name: string
  description: string
  size: string
  price: number
  quantity: number
  image: string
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

const clampQuantity = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.floor(quantity) || 1))

function toCartItem(product: Product, size: string | undefined, quantity: number): CartItem {
  const validSize = size && product.sizes.includes(size) ? size : product.sizes[0]
  return {
    key: `${product.id}|${validSize}`,
    id: product.id,
    name: product.name,
    description: product.tagline,
    size: validSize,
    price: product.price,
    quantity: clampQuantity(quantity),
    image: product.image,
  }
}

/** Relit le panier sauvegardé avec les prix actuels et sans les produits retirés. */
function loadCart(): CartItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")
    if (!Array.isArray(saved)) return []
    const items = new Map<string, CartItem>()
    for (const entry of saved) {
      const product = getProductById(String(entry?.id))
      if (!product) continue
      const item = toCartItem(product, entry.size, Number(entry.quantity))
      items.set(item.key, item)
    }
    return [...items.values()]
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setItems(loadCart())
    setIsLoaded(true)
  }, [])

  // On ne sauvegarde qu'après la lecture, sinon le panier serait effacé au chargement.
  useEffect(() => {
    if (!isLoaded) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Navigation privée : le panier reste valable jusqu'à la fermeture de la page.
    }
  }, [items, isLoaded])

  const addItem = (product: Product, size?: string, quantity = 1) => {
    const newItem = toCartItem(product, size, quantity)
    setItems((current) =>
      current.some((item) => item.key === newItem.key)
        ? current.map((item) =>
            item.key === newItem.key
              ? { ...item, quantity: clampQuantity(item.quantity + newItem.quantity) }
              : item,
          )
        : [...current, newItem],
    )
    setIsOpen(true)
  }

  const removeItem = (key: string) => setItems((current) => current.filter((item) => item.key !== key))

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity < 1) return removeItem(key)
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, quantity: clampQuantity(quantity) } : item)),
    )
  }

  const clearCart = () => setItems([])

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)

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
