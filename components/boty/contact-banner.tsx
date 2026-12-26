"use client"

import Link from "next/link"
import { ArrowRight, MessageCircle } from "lucide-react"
import { useSettings } from "@/components/settings-provider"
import { whatsappLink } from "@/lib/settings"

export function ContactBanner() {
  const { whatsappNumber } = useSettings()
  const whatsapp = whatsappLink(whatsappNumber, "Bonjour, je souhaite des informations sur vos box.")

  return (
    <section className="py-24 bg-primary">
      <div className="max-w-2xl mx-auto px-6 text-center">
        <h2 className="font-serif text-4xl leading-tight text-primary-foreground mb-4 text-balance md:text-7xl">
          Créons votre prochain événement
        </h2>
        <p className="text-lg text-primary-foreground/80 mb-10">
          Choisissez votre box en ligne, nous vous rappelons pour organiser la livraison.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/shop"
            className="group inline-flex items-center justify-center gap-2 bg-primary-foreground text-primary px-8 py-4 rounded-full text-sm tracking-wide boty-transition hover:bg-primary-foreground/90"
          >
            Voir nos box
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 boty-transition" />
          </Link>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 border border-primary-foreground/40 text-primary-foreground px-8 py-4 rounded-full text-sm tracking-wide boty-transition hover:bg-primary-foreground/10"
            >
              <MessageCircle className="w-4 h-4" />
              Écrire sur WhatsApp
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
