"use client"

import Link from "next/link"
import { Instagram, Facebook, MessageCircle } from "lucide-react"
import { useCatalog } from "@/components/catalog-provider"
import { useSettings } from "@/components/settings-provider"
import { whatsappLink } from "@/lib/settings"

export function Footer() {
  const { whatsappNumber, instagramUrl, facebookUrl } = useSettings()
  const { categories, products } = useCatalog()
  const shopLinks = [
    { name: "Toutes nos box", href: "/shop" },
    ...categories
      .filter((category) => products.some((product) => product.categoryId === category.id))
      .map(({ id, name }) => ({ name, href: `/shop?category=${encodeURIComponent(id)}` })),
  ]
  const whatsapp = whatsappLink(whatsappNumber, "Bonjour, je souhaite des informations sur vos box.")
  // Une icône n'apparaît que si son lien est réglé.
  const socials = [
    { label: "WhatsApp", href: whatsapp, icon: MessageCircle },
    { label: "Instagram", href: instagramUrl, icon: Instagram },
    { label: "Facebook", href: facebookUrl, icon: Facebook },
  ]

  return (
    <footer className="bg-[#2B160C] pt-20 pb-10 relative overflow-hidden">
      {/* Giant Background Text */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 pointer-events-none select-none z-0">
        <span className="font-serif text-[200px] sm:text-[200px] md:text-[400px] lg:text-[400px] xl:text-[400px] font-bold text-[#EABC3D]/10 whitespace-nowrap leading-none">
          Sys'y Box Events
        </span>
      </div>
      
      <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
        <div className="grid md:grid-cols-2 gap-10 mb-16">
          {/* Brand */}
          <div className="max-w-sm">
            <h2 className="font-serif text-3xl text-[#FCF8EF] mb-4">Sys'y Box Events</h2>
            <p className="text-sm text-[#EABC3D] leading-relaxed mb-6">
              Nous imaginons des événements élégants, chaleureux et inoubliables, pensés pour vous.
            </p>
            <div className="flex gap-4">
              {socials.map(
                ({ label, href, icon: Icon }) =>
                  href && (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-10 h-10 rounded-full bg-[#FCF8EF] flex items-center justify-center text-[#572D15]/60 hover:text-[#572D15] boty-transition boty-shadow"
                      aria-label={label}
                    >
                      <Icon className="w-4 h-4" />
                    </a>
                  ),
              )}
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="font-medium text-[#FCF8EF] mb-4">Boutique</h3>
            <ul className="space-y-3">
              {shopLinks.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-sm text-[#EABC3D] hover:text-[#FCF8EF] boty-transition"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-10 border-t border-[#C8982C]/50">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-[#EABC3D]">
              © {new Date().getFullYear()} Sys'y Box Events. Tous droits réservés.
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
