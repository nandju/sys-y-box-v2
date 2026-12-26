"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { MessageCircle, Minus, Phone, Plus, ShoppingCart, Truck } from "lucide-react"
import { maxQuantity, useCart } from "@/components/boty/cart-context"
import { DiscountBadge, ProductPrice } from "@/components/boty/product-price"
import { useCatalog } from "@/components/catalog-provider"
import { Countdown } from "@/components/countdown"
import { useSettings } from "@/components/settings-provider"
import { ProductRow } from "@/components/shop/product-row"
import { PLACEHOLDER_IMAGE, type Product, type ProductDetails } from "@/lib/catalog"
import { categoryUrl } from "@/lib/search"
import { whatsappLink } from "@/lib/settings"

export function ProductView({ productId, details }: { productId: string; details: ProductDetails }) {
  const { getProduct } = useCatalog()
  const product = getProduct(productId)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [productId])

  if (!product) {
    return (
      <main className="p-20 text-center">
        <h1 className="mb-4 text-2xl font-semibold">Ce produit n’est plus disponible</h1>
        <Link href="/shop" className="underline">Retour à la boutique</Link>
      </main>
    )
  }
  return <ProductPage product={product} details={details} />
}

function ProductPage({ product, details }: { product: Product; details: ProductDetails }) {
  const { products, categories } = useCatalog()
  const { whatsappNumber, content } = useSettings()
  const { addItem } = useCart()
  const [chosenSize, setSize] = useState(product.sizes[0])
  const [chosenQuantity, setQuantity] = useState(1)

  const size = product.sizes.includes(chosenSize) ? chosenSize : product.sizes[0]
  const max = maxQuantity(product)
  const quantity = Math.min(chosenQuantity, max)
  const category = categories.find(({ id }) => id === product.categoryId)
  const similar = products.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 12)
  const whatsapp = whatsappLink(whatsappNumber, `Bonjour, j’ai une question sur « ${product.name} ».`)

  const sections = [
    { title: "Détails", content: details.details },
    { title: "Utilisation", content: details.howToUse },
    { title: "Composition", content: details.ingredients },
  ].filter(({ content }) => content)

  const buyButton = (
    <button
      type="button"
      disabled={product.soldOut}
      onClick={() => addItem(product, size, quantity)}
      className="flex w-full items-center justify-center gap-3 rounded bg-[#EABC3D] px-6 py-3.5 font-semibold text-[#2B160C] hover:bg-[#DDAD2A] disabled:cursor-not-allowed disabled:bg-[#EDE6DC] disabled:text-[#5F544C]"
    >
      {!product.soldOut && <ShoppingCart className="h-5 w-5" />}
      {product.soldOut ? "Produit épuisé" : "Ajouter au panier"}
    </button>
  )

  return (
    <main className="mx-auto max-w-7xl space-y-3 px-2 py-3 pb-24 sm:space-y-4 sm:px-4 sm:py-4 lg:pb-4">
      <nav aria-label="Fil d’Ariane" className="px-1 text-sm text-[#6B5648]">
        <Link href="/" className="hover:underline">Accueil</Link> /{" "}
        {category && (
          <>
            <Link href={categoryUrl(category.id)} className="hover:underline">{category.name}</Link> /{" "}
          </>
        )}
        {product.name}
      </nav>

      <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-[1fr_18rem]">
        <div className="grid gap-5 rounded bg-white p-3 sm:p-5 md:grid-cols-2 md:gap-8">
          <Gallery product={product} />

          <div className="space-y-5">
            <div>
              {product.badge && (
                <span className="mb-2 inline-block rounded-sm bg-[#572D15] px-2 py-0.5 text-xs font-medium text-white">
                  {product.badge}
                </span>
              )}
              <h1 className="text-xl font-semibold leading-snug sm:text-2xl">{product.name}</h1>
              {product.tagline && <p className="mt-1 text-[#6B5648]">{product.tagline}</p>}
            </div>

            <div className="border-y border-[#EFE8DE] py-4">
              <div className="flex flex-wrap items-center gap-3">
                <ProductPrice product={product} className="text-2xl sm:text-3xl" />
                <DiscountBadge product={product} className="text-sm" />
              </div>
              {product.flashEndsAt && (
                <p className="mt-2 text-sm font-medium tabular-nums text-[#AA2D25]">
                  Vente éclair, fin dans <Countdown endsAt={product.flashEndsAt} />
                </p>
              )}
              {product.stock !== null && product.stock > 0 && product.stock <= 10 && (
                <p className="mt-2 text-sm text-[#AA2D25]">
                  {product.stock > 1 ? `${product.stock} articles restants` : "Dernier article"}
                </p>
              )}
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Taille</legend>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={option === size}
                    onClick={() => setSize(option)}
                    className={`rounded border px-4 py-2.5 text-sm ${
                      option === size
                        ? "border-[#572D15] bg-[#572D15] font-medium text-white"
                        : "border-[#B9A896] hover:border-[#572D15]"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>

            {!product.soldOut && (
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold">Quantité</span>
                <div className="flex items-center rounded border border-[#B9A896]">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity(quantity - 1)}
                    className="p-3 disabled:opacity-30"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-9 text-center font-medium tabular-nums" aria-live="polite">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    disabled={quantity >= max}
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-3 disabled:opacity-30"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Sur téléphone, le bouton reste toujours visible en bas de l'écran. */}
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#EFE8DE] bg-white p-3 lg:static lg:border-0 lg:p-0">
              {buyButton}
            </div>
          </div>
        </div>

        <aside className="space-y-4 rounded bg-white p-4 text-sm">
          <h2 className="font-semibold">Livraison et commande</h2>
          {details.delivery && (
            <p className="flex gap-3 whitespace-pre-line">
              <Truck className="h-5 w-5 shrink-0 text-[#C8982C]" /> {details.delivery}
            </p>
          )}
          {content.product_note && (
            <p className="flex gap-3">
              <Phone className="h-5 w-5 shrink-0 text-[#C8982C]" /> {content.product_note}
            </p>
          )}
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded border border-[#572D15] px-4 py-2.5 font-semibold hover:bg-[#F5F1EA]"
            >
              <MessageCircle className="h-5 w-5" /> Poser une question
            </a>
          )}
        </aside>
      </div>

      {(product.description || sections.length > 0) && (
        <section className="space-y-5 rounded bg-white p-4 sm:p-5">
          <h2 className="border-b border-[#EFE8DE] pb-3 text-lg font-semibold">Description</h2>
          {product.description && <p className="max-w-3xl whitespace-pre-line leading-relaxed">{product.description}</p>}
          {sections.map(({ title, content }) => (
            <div key={title} className="max-w-3xl">
              <h3 className="mb-1 font-semibold">{title}</h3>
              <p className="whitespace-pre-line leading-relaxed text-[#4A3223]">{content}</p>
            </div>
          ))}
        </section>
      )}

      <ProductRow title="Vous aimerez aussi" products={similar} href={category && categoryUrl(category.id)} />
    </main>
  )
}

function Gallery({ product }: { product: Product }) {
  const [selected, setSelected] = useState(0)
  const images = product.images.length > 0 ? product.images : [PLACEHOLDER_IMAGE]

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded bg-[#F5F1EA]">
        <Image src={images[selected] ?? images[0]} alt={product.name} fill priority className="object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              aria-label={`Photo ${index + 1}`}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded border-2 ${
                index === selected ? "border-[#C8982C]" : "border-transparent"
              }`}
            >
              <Image src={image} alt="" fill className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
