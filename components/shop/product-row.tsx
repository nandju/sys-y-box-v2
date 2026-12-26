import Link from "next/link"
import type { ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import { ProductCard } from "@/components/shop/product-card"
import type { Product } from "@/lib/catalog"

interface Props {
  title: string
  href?: string
  products: Product[]
  /** Contenu ajouté dans le bandeau, par exemple un compte à rebours. */
  extra?: ReactNode
  highlight?: boolean
}

/** Bandeau de titre et rangée de produits qui défile sur le côté. */
export function ProductRow({ title, href, products, extra, highlight = false }: Props) {
  if (products.length === 0) return null
  return (
    <section aria-label={title} className="overflow-hidden rounded bg-white">
      <div
        className={`flex flex-wrap items-center gap-x-4 px-3 py-2.5 sm:px-4 ${
          highlight ? "bg-[#AA2D25] text-white" : "bg-[#F6E3AE] text-[#2B160C]"
        }`}
      >
        <h2 className="text-base font-semibold sm:text-lg">{title}</h2>
        {extra}
        {href && (
          <Link href={href} className="ml-auto flex items-center text-sm font-medium hover:underline">
            Voir tout <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      <ul className="flex snap-x gap-2 overflow-x-auto p-2 sm:gap-3 sm:p-3">
        {products.map((product) => (
          <li key={product.id} className="flex w-[44%] shrink-0 snap-start sm:w-[30%] md:w-[23%] lg:w-[calc((100%-3.75rem)/6)]">
            <ProductCard product={product} className="w-full border border-[#EFE8DE]" />
          </li>
        ))}
      </ul>
    </section>
  )
}
