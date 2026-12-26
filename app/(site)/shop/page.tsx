import type { Metadata } from "next"
import { Suspense } from "react"
import { ShopView } from "@/components/shop/shop-view"
import SpecialOrderBubble from "@/components/special-order-bubble/SpecialOrderBubble"

export const metadata: Metadata = { title: "Boutique — Sys’y Box Events" }

export default function ShopPage() {
  return (
    <main>
      <Suspense fallback={<div className="min-h-screen" />}>
        <ShopView />
      </Suspense>
      <SpecialOrderBubble />
    </main>
  )
}
