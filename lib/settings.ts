import { defaultContent, type SiteContent } from "@/lib/content"

/** Réglages du site, modifiables dans le tableau de bord. */
export interface SiteSettings {
  whatsappNumber: string
  instagramUrl: string
  facebookUrl: string
  content: SiteContent
}

export const defaultSettings: SiteSettings = {
  whatsappNumber: "",
  instagramUrl: "",
  facebookUrl: "",
  content: defaultContent,
}

/** Accepte "07 08 09 10 11", "+225 0708091011" ou "00225...". Renvoie "" si le numéro est inutilisable. */
export function normalizeWhatsapp(input: string): string {
  let digits = input.replace(/\D/g, "").replace(/^00/, "")
  if (digits.length === 10 && digits.startsWith("0")) digits = `225${digits}`
  return digits.length >= 11 && digits.length <= 15 ? digits : ""
}

/** Lien WhatsApp avec message prérempli, ou null si aucun numéro n'est réglé. */
export function whatsappLink(number: string, message: string): string | null {
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null
}

/** N'accepte que les liens https, pour ne jamais afficher un lien cassé ou dangereux. */
export function safeUrl(input: string): string {
  try {
    const url = new URL(input.trim())
    return url.protocol === "https:" ? url.toString() : ""
  } catch {
    return ""
  }
}
