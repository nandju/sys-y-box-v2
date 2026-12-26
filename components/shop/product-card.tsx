import Image from "next/image"
import Link from "next/link"
import { DiscountBadge, ProductPrice } from "@/components/boty/product-price"
import { AddToCart } from "@/components/shop/add-to-cart"
import type { Product } from "@/lib/catalog"
import { cn } from "@/lib/utils"

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const { stock } = product
  return (
    <article
      className={cn(
        "relative flex flex-col overflow-hidden rounded bg-white text-[#2B160C] transition-shadow hover:shadow-lg",
        className,
      )}
    >
      <div className="relative aspect-square bg-[#F5F1EA]">
        <Image
          src={product.image}
          alt=""
          fill
          sizes="(min-width: 1024px) 200px, 50vw"
          className={`object-cover ${product.soldOut ? "opacity-50" : ""}`}
        />
        <DiscountBadge product={product} className="absolute right-2 top-2" />
        {product.badge && (
          <span className="absolute bottom-2 left-2 rounded-sm bg-[#572D15] px-1.5 py-0.5 text-xs font-medium text-white">
            {product.badge}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-2.5">
        <h3 className="line-clamp-2 text-sm leading-snug">
          {/* Le lien couvre toute la carte, sauf le bouton. */}
          <Link href={`/product/${product.id}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>
        <ProductPrice product={product} className="mt-1.5 text-base" />
        {stock !== null && stock > 0 && stock <= 10 && (
          <p className="mt-1 text-xs text-[#AA2D25]">
            {stock > 1 ? `${stock} articles restants` : "Dernier article"}
          </p>
        )}
        <div className="mt-auto pt-3">
          <AddToCart product={product} />
        </div>
      </div>
    </article>
  )
}
