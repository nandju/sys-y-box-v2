import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"

export const BUCKET = "photos"

/** Supprime du stockage les photos qui ne servent plus nulle part, pour économiser l'espace gratuit. */
export async function removeUnusedPhotos(supabase: SupabaseClient, urls: string[]) {
  const marker = `/storage/v1/object/public/${BUCKET}/`
  for (const url of urls.filter((u) => u.includes(marker))) {
    const name = url.split(marker)[1]
    const { data: isUsed, error } = await supabase.rpc("photo_is_used", { p_name: name })
    // Dans le doute, on garde la photo.
    if (error || isUsed !== false) continue
    const removal = await supabase.storage.from(BUCKET).remove([name])
    if (removal.error) console.error("Photo non supprimée :", removal.error.message)
  }
}
