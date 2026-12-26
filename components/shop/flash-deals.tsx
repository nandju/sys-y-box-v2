"use client"

import { useCatalog } from "@/components/catalog-provider"
import { Countdown } from "@/components/countdown"
import { ProductRow } from "@/components/shop/product-row"
import { PROMOS_URL } from "@/lib/search"

/** Bandeau "Ventes éclair". N'apparaît que si une vente est en cours. */
export function FlashDeals() {
  const { products } = useCatalog()
  const deals = products.filter((product) => product.flashEndsAt)
  if (deals.length === 0) return null

  return (
    <ProductRow
      title="Ventes éclair"
      href={PROMOS_URL}
      products={deals}
      highlight
      extra={
        <p className="text-sm tabular-nums">
          <span className="hidden sm:inline">Fin dans </span>
          <Countdown endsAt={Math.min(...deals.map((product) => product.flashEndsAt!))} className="font-semibold" />
        </p>
      }
    />
  )
}
