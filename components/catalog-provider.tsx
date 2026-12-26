"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { isVisibleAt, priceProduct, type Catalog, type Category, type Popup, type Product } from "@/lib/catalog"

interface CatalogContextType {
  products: Product[]
  categories: Category[]
  popups: Popup[]
  getProduct: (id: string) => Product | undefined
}

const CatalogContext = createContext<CatalogContextType | null>(null)

export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  // Même heure que le serveur au premier affichage, puis heure réelle : une vente
  // éclair commence et se termine à l'heure, même si la page est ouverte depuis longtemps.
  const [now, setNow] = useState(catalog.now)

  useEffect(() => {
    const update = () => setNow(Date.now())
    update()
    const boundaries = [
      ...catalog.products.flatMap((p) => p.flashes.flatMap((f) => [f.startsAt, f.endsAt])),
      ...catalog.popups.flatMap((p) => [p.startsAt, p.endsAt]),
    ].filter((t): t is number => t !== null && t > Date.now() && t - Date.now() < 86_400_000)
    const timers = [...new Set(boundaries)].map((t) => setTimeout(update, t - Date.now() + 50))
    return () => timers.forEach(clearTimeout)
  }, [catalog])

  const value = useMemo(() => {
    const products = catalog.products.map((product) => priceProduct(product, now))
    const byId = new Map(products.map((product) => [product.id, product]))
    return {
      products,
      // Une catégorie vide n'est pas proposée aux clients.
      categories: catalog.categories.filter((c) => products.some((p) => p.categoryId === c.id)),
      popups: catalog.popups.filter((popup) => isVisibleAt(popup, now)),
      getProduct: (id: string) => byId.get(id),
    }
  }, [catalog, now])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  const context = useContext(CatalogContext)
  if (!context) throw new Error("useCatalog doit être utilisé dans CatalogProvider")
  return context
}
