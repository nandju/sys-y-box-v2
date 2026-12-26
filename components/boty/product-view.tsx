"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronLeft, Minus, Plus, ChevronDown, Heart, Award, ShoppingBag, Check } from "lucide-react"
import { Header } from "@/components/boty/header"
import { Footer } from "@/components/boty/footer"
import { maxQuantity, useCart } from "@/components/boty/cart-context"
import { ProductBadge, ProductPrice } from "@/components/boty/product-price"
import { useCatalog } from "@/components/catalog-provider"
import { Countdown } from "@/components/countdown"
import { PLACEHOLDER_IMAGE, type ProductDetails } from "@/lib/catalog"

const benefits = [
  { icon: Heart, label: "100% Personnalisé" },
  { icon: Award, label: "Qualité Premium" },
  { icon: ShoppingBag, label: "Livraison Offerte" },
  { icon: Heart, label: "Éco-responsable" }
]

type AccordionSection = "details" | "howToUse" | "ingredients" | "delivery"

export function ProductView({ productId, details }: { productId: string; details: ProductDetails }) {
  const product = useCatalog().getProduct(productId)
  const { addItem } = useCart()

  const [selectedSize, setSelectedSize] = useState(product?.sizes[0] || "Standard")
  const [chosenQuantity, setQuantity] = useState(1)
  const [selectedImage, setSelectedImage] = useState(0)
  const [openAccordion, setOpenAccordion] = useState<AccordionSection | null>("details")
  const [isAdded, setIsAdded] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [productId])

  const toggleAccordion = (section: AccordionSection) => {
    setOpenAccordion(openAccordion === section ? null : section)
  }

  const handleAddToCart = () => {
    if (!product) return
    
    addItem(product, selectedSize, Math.min(chosenQuantity, maxQuantity(product)))
    setIsAdded(true)
    setTimeout(() => setIsAdded(false), 2000)
  }

  if (!product) {
    return (
      <main className="min-h-screen">
        <Header />
        <div className="pt-28 pb-20">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 text-center">
            <h1 className="font-serif text-4xl text-foreground mb-4">Produit non trouvé</h1>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground boty-transition"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour à la boutique
            </Link>
          </div>
        </div>
        <Footer />
      </main>
    )
  }

  const images = product.images.length > 0 ? product.images : [PLACEHOLDER_IMAGE]
  const max = maxQuantity(product)
  const quantity = Math.min(chosenQuantity, max)

  const accordionItems = [
    { key: "details", title: "Détails", content: details.details },
    { key: "howToUse", title: "Utilisation", content: details.howToUse },
    { key: "ingredients", title: "Composition", content: details.ingredients },
    { key: "delivery", title: "Livraison", content: details.delivery }
  ].filter((item): item is { key: AccordionSection; title: string; content: string } => Boolean(item.content))

  return (
    <main className="min-h-screen">
      <Header />
      
      <div className="pt-28 pb-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          {/* Back Link */}
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground boty-transition mb-8"
          >
            <ChevronLeft className="w-4 h-4" />
            Retour à la boutique
          </Link>

          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
            {/* Product Image */}
            <div>
            <div className="relative aspect-square rounded-3xl overflow-hidden bg-card boty-shadow">
              <Image
                src={images[selectedImage] ?? images[0]}
                alt={product.name}
                fill
                className="object-cover"
                priority
              />
              <ProductBadge product={product} className="left-4 top-4 px-3 py-1 text-xs" />
            </div>
              {images.length > 1 && (
                <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                  {images.map((image, index) => (
                    <button
                      key={image}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      aria-label={`Photo ${index + 1}`}
                      className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${
                        index === selectedImage ? "border-[#572D15]" : "border-transparent"
                      }`}
                    >
                      <Image src={image} alt="" fill className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="flex flex-col">
              {/* Header */}
              <div className="mb-8">
                <span className="text-sm tracking-[0.3em] uppercase text-primary mb-2 block">
                  SYS'Y BOX EVENTS
                </span>
                <h1 className="font-serif text-4xl md:text-5xl text-foreground mb-3">
                  {product.name}
                </h1>
                {product.tagline && (
                  <p className="text-lg text-muted-foreground italic mb-4">{product.tagline}</p>
                )}

                <p className="text-foreground/80 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Price */}
              <div className="mb-8 space-y-2">
                <ProductPrice product={product} className="text-3xl" />
                {product.flashEndsAt && (
                  <p className="text-sm font-medium text-[#AA2D25]">
                    Vente éclair, fin dans <Countdown endsAt={product.flashEndsAt} />
                  </p>
                )}
                {product.stock !== null && product.stock > 0 && product.stock <= 5 && (
                  <p className="text-sm text-[#572D15]">Plus que {product.stock} en stock</p>
                )}
              </div>

              {/* Size Selector */}
              <div className="mb-6">
                <label className="text-sm font-medium text-foreground mb-3 block">Taille</label>
                <div className="flex flex-wrap gap-3">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`px-6 py-3 rounded-full text-sm boty-transition boty-shadow ${
                        selectedSize === size
                          ? "bg-primary text-primary-foreground"
                          : "bg-card text-foreground hover:bg-card/80"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="mb-8">
                <label className="text-sm font-medium text-foreground mb-3 block">Quantité</label>
                <div className="inline-flex items-center gap-4 bg-card rounded-full px-2 py-2 boty-shadow">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-foreground/60 hover:text-foreground boty-transition"
                    aria-label="Diminuer la quantité"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-medium text-foreground">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(max, quantity + 1))}
                    className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-foreground/60 hover:text-foreground boty-transition"
                    aria-label="Augmenter la quantité"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Add to Cart Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 mb-10">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={product.soldOut}
                  className={`disabled:cursor-not-allowed disabled:opacity-60 flex-1 inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-sm tracking-wide boty-transition boty-shadow ${
                    isAdded
                      ? "bg-primary/80 text-primary-foreground"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      Ajouté au panier
                    </>
                  ) : (
                    product.soldOut ? "Produit épuisé" : "Ajouter au panier"
                  )}
                </button>
              </div>

              {/* Benefits */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
                {benefits.map((benefit) => (
                  <div
                    key={benefit.label}
                    className="flex flex-col items-center gap-2 p-4 boty-shadow bg-transparent shadow-none rounded-md"
                  >
                    <benefit.icon className="w-5 h-5 text-[#572D15]" />
                    <span className="text-xs text-muted-foreground text-center">{benefit.label}</span>
                  </div>
                ))}
              </div>

              {/* Accordion */}
              <div className="border-t border-border/50">
                {accordionItems.map((item) => (
                  <div key={item.key} className="border-b border-border/50">
                    <button
                      type="button"
                      onClick={() => toggleAccordion(item.key)}
                      className="w-full flex items-center justify-between py-5 text-left"
                    >
                      <span className="font-medium text-foreground">{item.title}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-muted-foreground boty-transition ${
                          openAccordion === item.key ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <div
                      className={`overflow-hidden boty-transition ${
                        openAccordion === item.key ? "max-h-96 pb-5" : "max-h-0"
                      }`}
                    >
                      <p className="whitespace-pre-line text-sm text-muted-foreground leading-relaxed">
                        {item.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  )
}
