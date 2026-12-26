"use client"

import { useState } from "react"
import { PLACEHOLDER_IMAGE } from "@/lib/catalog"
import { formatPrice } from "@/lib/utils"

interface Props {
  products: { id: string; name: string; price: number; images: string[] }[]
  initial: { product_id: string; price: number }[]
}

export function FlashItems({ products, initial }: Props) {
  const [prices, setPrices] = useState<Record<string, string>>(
    Object.fromEntries(initial.map((item) => [item.product_id, String(item.price)])),
  )

  const toggle = (id: string) =>
    setPrices((current) => {
      const { [id]: selected, ...others } = current
      return selected === undefined ? { ...current, [id]: "" } : others
    })

  return (
    <fieldset>
      <legend className="text-sm font-medium">Produits en vente éclair *</legend>
      <ul className="mt-2 divide-y divide-[#E8E0D6] rounded-lg border border-[#D9CFC4]">
        {products.map((product) => {
          const selected = prices[product.id] !== undefined
          return (
            <li key={product.id} className="flex flex-wrap items-center gap-3 p-3">
              <label className="flex min-w-0 flex-1 items-center gap-3">
                <input
                  type="checkbox"
                  name="product"
                  value={product.id}
                  checked={selected}
                  onChange={() => toggle(product.id)}
                  className="h-5 w-5 shrink-0 accent-[#572D15]"
                />
                <img src={product.images[0] ?? PLACEHOLDER_IMAGE} alt="" loading="lazy" className="h-11 w-11 rounded-md object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{product.name}</span>
                  <span className="text-sm text-[#6B5648]">{formatPrice(product.price)}</span>
                </span>
              </label>
              {selected && (
                <input
                  name={`price:${product.id}`}
                  inputMode="numeric"
                  required
                  value={prices[product.id]}
                  onChange={(e) => setPrices((current) => ({ ...current, [product.id]: e.target.value }))}
                  placeholder="Prix éclair"
                  aria-label={`Prix éclair pour ${product.name}`}
                  className="w-32 rounded-lg border border-[#D9CFC4] px-3 py-2 text-base"
                />
              )}
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}
