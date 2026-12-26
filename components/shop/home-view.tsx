"use client"

import { Gift, MessageCircle, Phone, Sparkles } from "lucide-react"
import { useCatalog } from "@/components/catalog-provider"
import { useSettings } from "@/components/settings-provider"
import { BannerCarousel } from "@/components/shop/banner-carousel"
import { CategoryTiles } from "@/components/shop/category-tiles"
import { FlashDeals } from "@/components/shop/flash-deals"
import { ProductRow } from "@/components/shop/product-row"
import { Reviews } from "@/components/shop/reviews"
import { discountPercent, type Product } from "@/lib/catalog"
import type { HomeBanner, Review } from "@/lib/content"
import { categoryUrl, PROMOS_URL } from "@/lib/search"
import { whatsappLink } from "@/lib/settings"

const PRODUCTS_PER_ROW = 12

interface Props {
  /** Bannières du tableau de bord. S'il n'y en a pas, elles sont créées à partir du catalogue. */
  customBanners: HomeBanner[]
  reviews: Review[]
}

export function HomeView({ customBanners, reviews }: Props) {
  const { products, categories } = useCatalog()
  const { whatsappNumber, content } = useSettings()
  const whatsapp = whatsappLink(whatsappNumber, "Bonjour, je souhaite des informations sur vos box.")

  const byCategory = new Map<string, Product[]>()
  for (const product of products) {
    byCategory.set(product.categoryId, [...(byCategory.get(product.categoryId) ?? []), product])
  }

  const promos = products.filter((product) => product.oldPrice)
  const bestPromo = Math.max(0, ...promos.map(discountPercent))

  const steps = [
    { icon: Gift, title: content.step1_title, text: content.step1_text },
    { icon: Phone, title: content.step2_title, text: content.step2_text },
    { icon: Sparkles, title: content.step3_title, text: content.step3_text },
  ]

  const automaticBanners: HomeBanner[] = [
    {
      id: "accueil",
      title: "Box cadeaux personnalisées",
      text: "Transformez chaque occasion en moment inoubliable.",
      image: "/image/page-accueil/motazphotography-package-6909091_1920.jpg",
      href: "/shop",
      button: "Voir la boutique",
    },
    ...(bestPromo > 0
      ? [
          {
            id: "promos",
            title: `Jusqu’à -${bestPromo} %`,
            text: "Profitez de nos promotions du moment.",
            image: promos[0].image,
            href: PROMOS_URL,
            button: "En profiter",
          },
        ]
      : []),
    ...categories.slice(0, 3).map((category) => {
      const product = byCategory.get(category.id)![0]
      return {
        id: category.id,
        title: category.name,
        text: product.tagline || product.name,
        image: product.image,
        href: categoryUrl(category.id),
        button: "Découvrir",
      }
    }),
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-3 px-2 py-3 sm:space-y-4 sm:px-4 sm:py-4">
      <h1 className="sr-only">Sys’y Box Events, box cadeaux personnalisées</h1>

      <BannerCarousel banners={customBanners.length > 0 ? customBanners : automaticBanners} />

      {categories.length > 1 && (
        <CategoryTiles categories={categories} imageOf={(id) => byCategory.get(id)![0].image} />
      )}

      <FlashDeals />

      {categories.map((category) => (
        <ProductRow
          key={category.id}
          title={category.name}
          href={categoryUrl(category.id)}
          products={byCategory.get(category.id)!.slice(0, PRODUCTS_PER_ROW)}
        />
      ))}

      {products.length === 0 && (
        <p className="rounded bg-white p-10 text-center">Nos produits arrivent très bientôt.</p>
      )}

      <ul className="grid gap-4 rounded bg-white p-5 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, index) => (
          <li key={index} className="flex items-center gap-4">
            <Icon className="h-9 w-9 shrink-0 text-[#C8982C]" strokeWidth={1.5} />
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-[#6B5648]">{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <Reviews reviews={reviews} />

      <section className="grid overflow-hidden rounded bg-white md:grid-cols-2">
        <video
          muted
          loop
          autoPlay
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="h-56 w-full object-cover md:h-80"
        >
          <source src="/movie/247338.mp4" type="video/mp4" />
        </video>
        <div className="flex flex-col items-start justify-center gap-4 p-6 md:p-10">
          <h2 className="text-2xl font-bold">{content.story_title}</h2>
          <p className="whitespace-pre-line text-[#4A3223]">{content.story_text}</p>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded bg-[#572D15] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2B160C]"
            >
              <MessageCircle className="h-5 w-5" /> {content.story_button}
            </a>
          )}
        </div>
      </section>
    </div>
  )
}
