"use client"

import Link from "next/link"
import { Clock, Facebook, Instagram, MapPin, MessageCircle, Phone } from "lucide-react"
import { useCatalog } from "@/components/catalog-provider"
import { useSettings } from "@/components/settings-provider"
import type { PageLink } from "@/lib/content"
import { categoryUrl } from "@/lib/search"
import { whatsappLink } from "@/lib/settings"

export function SiteFooter({ pages }: { pages: PageLink[] }) {
  const { whatsappNumber, instagramUrl, facebookUrl, content } = useSettings()
  const { categories } = useCatalog()
  // Un lien n'apparaît que s'il est réglé dans le tableau de bord.
  const socials = [
    {
      label: "WhatsApp",
      href: whatsappLink(whatsappNumber, "Bonjour, je souhaite des informations sur vos box."),
      icon: MessageCircle,
    },
    { label: "Instagram", href: instagramUrl, icon: Instagram },
    { label: "Facebook", href: facebookUrl, icon: Facebook },
  ].filter(({ href }) => href)

  return (
    <footer className="mt-4 bg-[#2B160C] text-[#FCF8EF]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="mb-2 text-lg font-semibold">Sys’y Box Events</p>
          <p className="whitespace-pre-line text-sm text-[#E9DCCB]">{content.footer_text}</p>
        </div>
        <nav aria-label="Boutique">
          <p className="mb-2 font-semibold">Boutique</p>
          <ul className="text-sm text-[#E9DCCB]">
            {[{ id: "", name: "Tous les produits" }, ...categories].map(({ id, name }) => (
              <li key={id}>
                <Link href={id ? categoryUrl(id) : "/shop"} className="block py-1.5 hover:underline">{name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        {pages.length > 0 && (
          <nav aria-label="Informations">
            <p className="mb-2 font-semibold">Informations</p>
            <ul className="text-sm text-[#E9DCCB]">
              {pages.map(({ slug, title }) => (
                <li key={slug}>
                  <Link href={`/infos/${slug}`} className="block py-1.5 hover:underline">{title}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {(socials.length > 0 || content.phone || content.address || content.hours) && (
          <div>
            <p className="mb-2 font-semibold">Nous contacter</p>
            <ul className="text-sm text-[#E9DCCB]">
              {content.phone && (
                <li>
                  <a href={`tel:${content.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-3 py-1.5 hover:underline">
                    <Phone className="h-5 w-5 shrink-0 text-[#EABC3D]" /> {content.phone}
                  </a>
                </li>
              )}
              {content.address && (
                <li className="flex gap-3 py-1.5">
                  <MapPin className="h-5 w-5 shrink-0 text-[#EABC3D]" /> {content.address}
                </li>
              )}
              {content.hours && (
                <li className="flex gap-3 whitespace-pre-line py-1.5">
                  <Clock className="h-5 w-5 shrink-0 text-[#EABC3D]" /> {content.hours}
                </li>
              )}
              {socials.map(({ label, href, icon: Icon }) => (
                <li key={label}>
                  <a href={href!} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 py-1.5 hover:underline">
                    <Icon className="h-5 w-5 text-[#EABC3D]" /> {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {/* Marge en bas sur téléphone, pour les boutons fixes. */}
      <p className="border-t border-white/15 px-5 pb-24 pt-4 text-center text-sm text-[#E9DCCB] lg:pb-4">
        © {new Date().getFullYear()} Sys’y Box Events. Tous droits réservés.
      </p>
    </footer>
  )
}
