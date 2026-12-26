import { discountPercent, type Product } from "@/lib/catalog"
import { cn, formatPrice } from "@/lib/utils"

export function ProductPrice({ product, className }: { product: Product; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className="whitespace-nowrap font-bold">{formatPrice(product.currentPrice)}</span>
      {product.oldPrice && (
        <span className="whitespace-nowrap text-[0.8em] text-[#6B5648] line-through">
          {formatPrice(product.oldPrice)}
        </span>
      )}
    </div>
  )
}

export function DiscountBadge({ product, className }: { product: Product; className?: string }) {
  const percent = discountPercent(product)
  if (percent <= 0) return null
  return (
    <span className={cn("rounded-sm bg-[#FBE9C0] px-1.5 py-0.5 text-xs font-semibold text-[#8A1F18]", className)}>
      -{percent} %
    </span>
  )
}
