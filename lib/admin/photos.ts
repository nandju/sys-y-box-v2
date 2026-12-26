import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"

export const BUCKET = "photos"

/** Supprime du stockage les photos qui ne servent plus nulle part, pour économiser l'espace gratuit. */
export async function removeUnusedPhotos(supabase: SupabaseClient, urls: string[]) {
  const marker = `/storage/v1/object/public/${BUCKET}/`
  for (const url of urls.filter((u) => u.includes(marker))) {
    const count = { count: "exact", head: true } as const
    const uses = await Promise.all([
      supabase.from("products").select("id", count).contains("images", [url]),
      supabase.from("popups").select("id", count).eq("image", url),
      supabase.from("orders").select("id", count).contains("items", JSON.stringify([{ image: url }])),
    ])
    if (uses.some((use) => use.error || use.count)) continue
    const { error } = await supabase.storage.from(BUCKET).remove([url.split(marker)[1]])
    if (error) console.error("Photo non supprimée :", error.message)
  }
}
