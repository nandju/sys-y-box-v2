import "server-only"
import { cache } from "react"
import type { HomeBanner, PageLink, Review } from "@/lib/content"
import { getSupabase } from "@/lib/supabase/server"

/** Ces contenus ne bloquent pas la vente : en cas de panne, le site s'affiche sans eux. */
const warn = (error: { message: string } | null) => {
  if (error) console.error("Lecture du contenu impossible (avez-vous lancé 04_contenu.sql ?) :", error.message)
}

export async function getHomeContent(): Promise<{ banners: HomeBanner[]; reviews: Review[] }> {
  const supabase = getSupabase()
  if (!supabase) return { banners: [], reviews: [] }
  const [banners, reviews] = await Promise.all([
    supabase
      .from("banners")
      .select("id, title, message, image, button_label, button_url")
      .eq("active", true)
      .order("position")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("reviews")
      .select("id, name, detail, message, rating")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(20),
  ])
  warn(banners.error ?? reviews.error)
  return {
    banners: (banners.data ?? []).map((banner) => ({
      id: banner.id,
      title: banner.title,
      text: banner.message,
      image: banner.image,
      href: banner.button_url,
      button: banner.button_label,
    })),
    reviews: reviews.data ?? [],
  }
}

/** Pages publiées et remplies, pour le pied de page. */
export async function getPageLinks(): Promise<PageLink[]> {
  const { data, error } =
    (await getSupabase()?.from("pages").select("slug, title").eq("active", true).neq("body", "").order("position")) ??
    { data: null, error: null }
  warn(error)
  return data ?? []
}

export const getPage = cache(async (slug: string) => {
  const supabase = getSupabase()
  if (!supabase) return null
  const { data, error } = await supabase
    .from("pages")
    .select("title, body")
    .eq("slug", slug)
    .eq("active", true)
    .neq("body", "")
    .maybeSingle()
  if (error) throw new Error(`Lecture de la page impossible : ${error.message}`)
  return data as { title: string; body: string } | null
})
