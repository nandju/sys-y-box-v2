"use client"

import Image from "next/image"
import Link from "next/link"
import { useCatalog } from "@/components/catalog-provider"
import { Countdown } from "@/components/countdown"
import { discountPercent } from "@/lib/catalog"
import { formatPrice } from "@/lib/utils"
import styles from "./flash-deals.module.css"

/** Bandeau "Ventes éclair". N'apparaît que si une vente est en cours. */
export function FlashDeals() {
  const { products } = useCatalog()
  const deals = products.filter((product) => product.flashEndsAt)
  if (deals.length === 0) return null

  const nextEnd = Math.min(...deals.map((product) => product.flashEndsAt!))

  return (
    <section className={styles.section} aria-label="Ventes éclair">
      <div className={styles.header}>
        <h2 className={styles.title}>Ventes éclair</h2>
        <div className={styles.headerRight}>
          <p className={styles.countdownTime}>
            Fin dans <Countdown endsAt={nextEnd} />
          </p>
          <Link href="/shop?category=promos" className={styles.arrowButton} aria-label="Voir toutes les promotions">
            →
          </Link>
        </div>
      </div>

      <div className={styles.dealsTrack}>
        {deals.map((product) => (
          <Link key={product.id} href={`/product/${product.id}`} className={styles.card}>
            <div className={styles.imageWrapper}>
              <span className={styles.discountBadge}>-{discountPercent(product)}%</span>
              <Image src={product.image} alt={product.name} fill sizes="220px" className={styles.productImage} />
            </div>
            <div className={styles.cardBody}>
              {product.stock !== null && (
                <span className={styles.stockLabel}>
                  {product.soldOut ? "Épuisé" : `${product.stock} en stock`}
                </span>
              )}
              <h3 className={styles.productName}>{product.name}</h3>
              <div className={styles.priceRow}>
                <span className={styles.price}>{formatPrice(product.currentPrice)}</span>
                {product.oldPrice && <span className={styles.oldPrice}>{formatPrice(product.oldPrice)}</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
