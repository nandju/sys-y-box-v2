"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronRight, Menu, MessageCircle, ShoppingCart } from "lucide-react"
import { useCart } from "@/components/boty/cart-context"
import { CartDrawer } from "@/components/boty/cart-drawer"
import { useCatalog } from "@/components/catalog-provider"
import { useSettings } from "@/components/settings-provider"
import { SearchBar } from "@/components/shop/search-bar"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { categoryUrl, PROMOS_URL } from "@/lib/search"
import { whatsappLink } from "@/lib/settings"

export function SiteHeader() {
  const { setIsOpen, itemCount } = useCart()
  const { categories, products } = useCatalog()
  const { whatsappNumber, content } = useSettings()
  const whatsapp = whatsappLink(whatsappNumber, "Bonjour, je souhaite des informations sur vos box.")
  const hasPromos = products.some((product) => product.oldPrice)

  const links = [
    { name: "Tous les produits", href: "/shop" },
    ...(hasPromos ? [{ name: "Promotions", href: PROMOS_URL }] : []),
    ...categories.map(({ id, name }) => ({ name, href: categoryUrl(id) })),
  ]

  return (
    <>
      {content.announcement && (
        <p className="bg-[#572D15] px-4 py-2 text-center text-xs text-[#FCF8EF] sm:text-sm">{content.announcement}</p>
      )}
      <header className="sticky top-0 z-40 bg-white text-[#2B160C] shadow-sm">
        <div className="mx-auto grid max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 px-3 py-2 sm:px-4 lg:gap-x-8">
          <div className="flex items-center gap-1">
            <MobileMenu links={links} whatsapp={whatsapp} />
            <Link href="/" aria-label="Sys’y Box Events, accueil">
              <img
                src="/images/sysy-box-logo-header.png"
                alt="Sys’y Box Events"
                width={260}
                height={240}
                className="h-12 w-auto lg:h-16"
              />
            </Link>
          </div>

          <div className="order-last col-span-3 lg:order-none lg:col-span-1">
            <SearchBar />
          </div>

          <div className="col-start-3 flex items-center gap-1 sm:gap-3">
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded p-2 text-sm font-medium hover:bg-[#F5F1EA]"
              >
                <MessageCircle className="h-6 w-6" />
                <span className="sr-only sm:not-sr-only">Aide</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label={itemCount > 0 ? `Panier, ${itemCount} ${itemCount > 1 ? "articles" : "article"}` : "Panier"}
              className="flex items-center gap-2 rounded p-2 text-sm font-medium hover:bg-[#F5F1EA]"
            >
              <span className="relative">
                <ShoppingCart className="h-6 w-6" />
                {itemCount > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#AA2D25] px-1 text-xs font-semibold text-white">
                    {itemCount}
                  </span>
                )}
              </span>
              <span className="hidden sm:inline">Panier</span>
            </button>
          </div>
        </div>

        <nav aria-label="Catégories" className="hidden border-t border-[#EFE8DE] lg:block">
          <ul className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4">
            {links.map(({ name, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={`block whitespace-nowrap border-b-2 border-transparent py-2.5 text-sm hover:border-[#EABC3D] ${
                    href === PROMOS_URL ? "font-semibold text-[#AA2D25]" : ""
                  }`}
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <CartDrawer />
    </>
  )
}

function MobileMenu({ links, whatsapp }: { links: { name: string; href: string }[]; whatsapp: string | null }) {
  const [isOpen, setIsOpen] = useState(false)
  const itemClass = "flex items-center justify-between border-b border-[#EFE8DE] px-5 py-4 text-base"

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger className="rounded p-2 lg:hidden" aria-label="Ouvrir le menu">
        <Menu className="h-6 w-6" />
      </SheetTrigger>
      <SheetContent side="left" className="w-[85%] max-w-sm gap-0 overflow-y-auto bg-white p-0 text-[#2B160C]">
        <SheetHeader className="bg-[#F6E3AE] px-5 py-4">
          <SheetTitle className="text-[#2B160C]">Nos catégories</SheetTitle>
          <SheetDescription className="sr-only">Menu de la boutique</SheetDescription>
        </SheetHeader>
        <nav aria-label="Menu">
          {links.map(({ name, href }) => (
            <Link key={href} href={href} onClick={() => setIsOpen(false)} className={itemClass}>
              {name}
              <ChevronRight className="h-5 w-5 text-[#6B5648]" />
            </Link>
          ))}
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={itemClass}>
              Écrire sur WhatsApp
              <MessageCircle className="h-5 w-5 text-[#6B5648]" />
            </a>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  )
}
