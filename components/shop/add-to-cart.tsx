"use client"

import { useState } from "react"
import { useCart } from "@/components/boty/cart-context"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { Product } from "@/lib/catalog"

/** Ajout rapide depuis une liste. Demande la taille s'il y en a plusieurs. */
export function AddToCart({ product }: { product: Product }) {
  const { addItem } = useCart()
  const [isChoosing, setIsChoosing] = useState(false)

  if (product.soldOut) {
    return <p className="rounded bg-[#EDE6DC] py-2.5 text-center text-sm font-medium text-[#5F544C]">Épuisé</p>
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Ajouter ${product.name} au panier`}
        onClick={() => (product.sizes.length > 1 ? setIsChoosing(true) : addItem(product))}
        className="relative z-10 w-full rounded bg-[#EABC3D] py-2.5 text-sm font-semibold text-[#2B160C] hover:bg-[#DDAD2A]"
      >
        Ajouter
        <span className="hidden sm:inline"> au panier</span>
      </button>
      <Dialog open={isChoosing} onOpenChange={setIsChoosing}>
        <DialogContent className="max-w-sm bg-white text-[#2B160C]">
          <DialogHeader>
            <DialogTitle>Choisissez une taille</DialogTitle>
            <DialogDescription>{product.name}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {product.sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => {
                  setIsChoosing(false)
                  addItem(product, size)
                }}
                className="rounded border border-[#B9A896] px-4 py-3 text-left font-medium hover:border-[#572D15] hover:bg-[#F5F1EA]"
              >
                {size}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
