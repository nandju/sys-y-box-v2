import { discountPercent, type Product } from "@/lib/catalog"
import { cn, formatPrice } from "@/lib/utils"

export function ProductPrice({ product, className }: { product: Product; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn("font-medium", product.flashEndsAt ? "text-[#AA2D25]" : "text-[#572D15]")}>
        {formatPrice(product.currentPrice)}
      </span>
      {product.oldPrice && (
        <span className="text-[0.8em] text-[#2B160C]/70 line-through">{formatPrice(product.oldPrice)}</span>
      )}
    </div>
  )
}

/** Étiquette sur la photo : épuisé, vente éclair, ou texte choisi dans le tableau de bord. */
export function ProductBadge({ product, className }: { product: Product; className?: string }) {
  const [text, color] = product.soldOut
    ? ["Épuisé", "bg-[#5F544C] text-white"]
    : product.flashEndsAt
      ? [`-${discountPercent(product)} %`, "bg-[#AA2D25] text-[#FCF8EF]"]
      : product.badge === "Promo"
        ? [product.badge, "bg-[#AA2D25] text-[#FCF8EF]"]
        : product.badge === "Nouveau"
          ? [product.badge, "bg-[#EABC3D] text-[#572D15]"]
          : [product.badge, "bg-[#C8982C] text-[#2B160C]"]
  if (!text) return null
  return <span className={cn("absolute rounded-full tracking-wide", color, className)}>{text}</span>
}
