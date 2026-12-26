"use server"

import type { FormState } from "@/app/admin/actions"
import { requireSupabase } from "@/lib/admin/data"
import { checkbox, FieldError, images, integer, link, text } from "@/lib/admin/fields"
import { BUCKET, removeUnusedPhotos } from "@/lib/admin/photos"
import { check, GONE, run } from "@/lib/admin/run"
import { contentFields } from "@/lib/content"

const LIST = "/admin/contenu"

export async function saveTexts(form: FormData): Promise<FormState> {
  return run(async () => {
    const content: Record<string, string> = {}
    for (const { key, label, value, max, optional } of contentFields) {
      const input = text(form, key, label, max, !optional)
      // Un texte non modifié n'est pas enregistré.
      if (input !== value) content[key] = input
    }
    check((await requireSupabase().from("site_settings").upsert({ id: 1, content })).error)
  })
}

export async function saveBanner(id: string | null, form: FormData): Promise<FormState> {
  return run(async () => {
    const [image] = images(form, "images", 1)
    if (!image) throw new FieldError("Choisissez une photo.")
    const row = {
      title: text(form, "title", "Titre", 60, true),
      message: text(form, "message", "Texte", 140),
      image,
      button_label: text(form, "button_label", "Texte du bouton", 30, true),
      button_url: link(form, "button_url", "Lien du bouton"),
      position: integer(form, "position", "Ordre d'affichage", 0, 9999) ?? 0,
      active: checkbox(form, "active"),
    }
    if (!row.button_url) throw new FieldError("Indiquez le lien du bouton.")

    const supabase = requireSupabase()
    if (!id) {
      check((await supabase.from("banners").insert(row)).error)
      return LIST
    }
    const { data: previous, error } = await supabase.from("banners").select("image").eq("id", id).maybeSingle()
    check(error)
    if (!previous) throw new FieldError(GONE)
    check((await supabase.from("banners").update(row).eq("id", id)).error)
    if (previous.image !== image) await removeUnusedPhotos(supabase, [previous.image])
    return LIST
  })
}

export async function saveReview(id: string | null, form: FormData): Promise<FormState> {
  return run(async () => {
    const row = {
      name: text(form, "name", "Nom", 60, true),
      detail: text(form, "detail", "Précision", 80),
      message: text(form, "message", "Avis", 600, true),
      rating: integer(form, "rating", "Note", 1, 5),
      active: checkbox(form, "active"),
    }
    const reviews = requireSupabase().from("reviews")
    check((id ? await reviews.update(row).eq("id", id) : await reviews.insert(row)).error)
    return LIST
  })
}

export async function savePage(slug: string, form: FormData): Promise<FormState> {
  return run(async () => {
    const row = {
      title: text(form, "title", "Titre", 80, true),
      body: text(form, "body", "Contenu", 20_000),
      active: checkbox(form, "active"),
    }
    if (row.active && !row.body) throw new FieldError("Remplissez la page avant de la publier.")
    check((await requireSupabase().from("pages").update(row).eq("slug", slug)).error)
    return LIST
  })
}

export async function deleteContent(kind: "banniere" | "avis", id: string): Promise<FormState> {
  return run(async () => {
    const supabase = requireSupabase()
    if (kind === "avis") check((await supabase.from("reviews").delete().eq("id", id)).error)
    else if (kind === "banniere") {
      const { data, error } = await supabase.from("banners").delete().eq("id", id).select("image")
      check(error)
      await removeUnusedPhotos(supabase, [data?.[0]?.image ?? ""])
    }
    return LIST
  })
}

// Espace Supabase -------------------------------------------------------------

export async function savePlan(plan: string): Promise<FormState> {
  return run(async () => {
    if (plan !== "free" && plan !== "pro") throw new FieldError("Abonnement inconnu.")
    check((await requireSupabase().from("site_settings").upsert({ id: 1, supabase_plan: plan })).error)
  })
}

export async function cleanPhotos(): Promise<FormState> {
  return run(async () => {
    const supabase = requireSupabase()
    const { data, error } = await supabase.rpc("unused_photos")
    check(error)
    const names = (data as { name: string }[]).map(({ name }) => name)
    if (names.length === 0) return
    const removal = await supabase.storage.from(BUCKET).remove(names)
    if (removal.error) throw new Error(removal.error.message)
  })
}
