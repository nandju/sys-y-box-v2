"use client"

import Image from "next/image"
import Link from "next/link"
import { ChevronRight, Gift, MessageCircle, Phone, Sparkles } from "lucide-react"
import { useCatalog } from "@/components/catalog-provider"
import { useSettings } from "@/components/settings-provider"
import { BannerCarousel, type Banner } from "@/components/shop/banner-carousel"
import { FlashDeals } from "@/components/shop/flash-deals"
import { ProductRow } from "@/components/shop/product-row"
import { discountPercent, type Product } from "@/lib/catalog"
import { categoryUrl, PROMOS_URL } from "@/lib/search"
import { whatsappLink } from "@/lib/settings"

const PRODUCTS_PER_ROW = 12

const steps = [
  { icon: Gift, title: "Choisissez", text: "Ajoutez vos box au panier, sans créer de compte" },
  { icon: Phone, title: "On vous rappelle", text: "Nous confirmons la commande et la livraison" },
  { icon: Sparkles, title: "Offrez", text: "Un cadeau personnalisé, prêt à émouvoir" },
]

export function HomeView() {
  const { products, categories } = useCatalog()
  const { whatsappNumber } = useSettings()
  const whatsapp = whatsappLink(whatsappNumber, "Bonjour, je souhaite des informations sur vos box.")

  const byCategory = new Map<string, Product[]>()
  for (const product of products) {
    byCategory.set(product.categoryId, [...(byCategory.get(product.categoryId) ?? []), product])
  }

  const promos = products.filter((product) => product.oldPrice)
  const bestPromo = Math.max(0, ...promos.map(discountPercent))

  const banners: Banner[] = [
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

      <div className="grid gap-4 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="Rayons" className="hidden overflow-y-auto rounded bg-white py-2 lg:block lg:h-[23rem]">
          {[{ id: "", name: "Tous les produits" }, ...categories].map(({ id, name }) => (
            <Link
              key={id}
              href={id ? categoryUrl(id) : "/shop"}
              className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm hover:bg-[#F5F1EA]"
            >
              {name}
              <ChevronRight className="h-4 w-4 shrink-0 text-[#6B5648]" />
            </Link>
          ))}
        </nav>
        <BannerCarousel banners={banners} />
      </div>

      {categories.length > 1 && (
        <ul className="flex gap-3 overflow-x-auto rounded bg-white p-3 sm:gap-6 sm:p-4 lg:justify-center">
          {categories.map((category) => (
            <li key={category.id} className="w-24 shrink-0 sm:w-32">
              <Link href={categoryUrl(category.id)} className="group block text-center">
                <span className="relative block aspect-square overflow-hidden rounded bg-[#F5F1EA]">
                  <Image
                    src={byCategory.get(category.id)![0].image}
                    alt=""
                    fill
                    className="object-cover transition-transform group-hover:scale-105"
                  />
                </span>
                <span className="mt-2 block text-xs font-medium sm:text-sm">{category.name}</span>
              </Link>
            </li>
          ))}
        </ul>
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
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-4">
            <Icon className="h-9 w-9 shrink-0 text-[#C8982C]" strokeWidth={1.5} />
            <div>
              <p className="font-semibold">{title}</p>
              <p className="text-sm text-[#6B5648]">{text}</p>
            </div>
          </li>
        ))}
      </ul>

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
          <h2 className="text-2xl font-bold">L’art de créer des souvenirs</h2>
          <p className="text-[#4A3223]">
            Chaque événement mérite d’être unique. Nous composons chaque box avec soin, pour les particuliers comme pour
            les entreprises.
          </p>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded bg-[#572D15] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2B160C]"
            >
              <MessageCircle className="h-5 w-5" /> Parler de votre événement
            </a>
          )}
        </div>
      </section>
    </div>
  )
}
