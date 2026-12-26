import "server-only"
import { cache } from "react"
import { mergeContent } from "@/lib/content"
import { getSupabase } from "@/lib/supabase/server"
import { defaultSettings, normalizeWhatsapp, safeUrl, type SiteSettings } from "@/lib/settings"

/** Lit les réglages. En cas de panne, le site reste affiché avec les valeurs par défaut. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  const supabase = getSupabase()
  if (!supabase) return defaultSettings

  const { data, error } = await supabase
    .from("site_settings")
    .select("whatsapp_number, instagram_url, facebook_url, content")
    .eq("id", 1)
    .maybeSingle()

  if (error || !data) {
    if (error) console.error("Lecture des réglages impossible :", error.message)
    return defaultSettings
  }

  return {
    whatsappNumber: normalizeWhatsapp(data.whatsapp_number),
    instagramUrl: safeUrl(data.instagram_url),
    facebookUrl: safeUrl(data.facebook_url),
    content: mergeContent(data.content),
  }
})
