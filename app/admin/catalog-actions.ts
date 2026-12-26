"use server"

import { randomBytes } from "node:crypto"
import { revalidatePath } from "next/cache"
import type { PostgrestError } from "@supabase/supabase-js"
import type { FormState } from "@/app/admin/actions"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"
import {
  checkbox, checkPeriod, date, FieldError, images, integer, requiredInteger, slugify, text,
} from "@/lib/admin/fields"
import { removeUnusedPhotos } from "@/lib/admin/photos"
import { safeUrl } from "@/lib/settings"

/** Vérifie l'accès, traduit les erreurs, puis met le site à jour. */
async function run(action: () => Promise<string | void>): Promise<FormState> {
  await requireAdmin()
  try {
    const redirectTo = await action()
    revalidatePath("/", "layout")
    return { success: "Enregistré. Le site est à jour.", redirectTo: redirectTo ?? undefined }
  } catch (error) {
    if (error instanceof FieldError) return { error: error.message }
    console.error("Enregistrement impossible :", error)
    return { error: "L'enregistrement a échoué. Réessayez." }
  }
}

function check(error: PostgrestError | null, messages: Record<string, string> = {}) {
  if (!error) return
  if (error.code === "SY001") throw new FieldError(error.message)
  if (messages[error.code]) throw new FieldError(messages[error.code])
  throw new Error(error.message)
}

const GONE = "Cet élément n'existe plus. Revenez à la liste."

// Produits ------------------------------------------------------------------

export async function saveProduct(id: string | null, form: FormData): Promise<FormState> {
  return run(async () => {
    const name = text(form, "name", "Nom", 120, true)
    const price = requiredInteger(form, "price", "Prix", 1)
    const originalPrice = integer(form, "original_price", "Ancien prix", 1)
    if (originalPrice !== null && originalPrice <= price) {
      throw new FieldError("L'ancien prix doit être plus élevé que le prix.")
    }
    const sizes = [
      ...new Set(text(form, "sizes", "Tailles", 300).split(",").map((s) => s.trim()).filter(Boolean)),
    ]
    const row = {
      name,
      price,
      original_price: originalPrice,
      tagline: text(form, "tagline", "Phrase d'accroche", 160),
      description: text(form, "description", "Description", 600),
      images: images(form, "images", 6),
      sizes: sizes.length > 0 ? sizes : ["Standard"],
      details: text(form, "details", "Détails", 3000),
      how_to_use: text(form, "how_to_use", "Utilisation", 3000),
      ingredients: text(form, "ingredients", "Composition", 3000),
      delivery: text(form, "delivery", "Livraison", 1000),
      badge: text(form, "badge", "Étiquette", 30),
      category_id: text(form, "category_id", "Catégorie", 60, true),
      active: checkbox(form, "active"),
      position: integer(form, "position", "Ordre d'affichage", 0, 9999) ?? 0,
    }
    // Le stock n'est écrit que s'il a été modifié : une commande arrivée
    // pendant la saisie ne doit pas être effacée.
    const stock = integer(form, "stock", "Stock", 0, 100_000)
    const stockChanged = text(form, "stock", "Stock", 20) !== text(form, "initial_stock", "Stock", 20)
    const messages = { "23503": "Cette catégorie n'existe plus. Rechargez la page." }
    const supabase = requireSupabase()

    if (!id) {
      const newId = `${slugify(name) || "produit"}-${randomBytes(3).toString("hex")}`
      const { error } = await supabase.from("products").insert({ ...row, stock, id: newId })
      check(error, messages)
      return "/admin/produits"
    }

    const { data: previous, error: readError } = await supabase
      .from("products").select("images").eq("id", id).maybeSingle()
    check(readError)
    if (!previous) throw new FieldError(GONE)
    const { error } = await supabase
      .from("products").update(stockChanged ? { ...row, stock } : row).eq("id", id)
    check(error, messages)
    await removeUnusedPhotos(supabase, previous.images.filter((image: string) => !row.images.includes(image)))
    return "/admin/produits"
  })
}

export async function deleteProduct(id: string): Promise<FormState> {
  return run(async () => {
    const supabase = requireSupabase()
    const { data, error } = await supabase.from("products").delete().eq("id", id).select("images")
    check(error)
    await removeUnusedPhotos(supabase, data?.[0]?.images ?? [])
    return "/admin/produits"
  })
}

// Catégories ----------------------------------------------------------------

export async function saveCategory(id: string | null, form: FormData): Promise<FormState> {
  return run(async () => {
    const name = text(form, "name", "Nom", 40, true)
    const supabase = requireSupabase()
    if (id) {
      check((await supabase.from("categories").update({ name }).eq("id", id)).error)
      return
    }
    const slug = slugify(name)
    // "all" et "promos" sont déjà utilisés par les filtres de la boutique.
    if (!slug || slug === "all" || slug === "promos") throw new FieldError("Choisissez un autre nom.")
    const { count, error } = await supabase.from("categories").select("id", { count: "exact", head: true })
    check(error)
    const inserted = await supabase.from("categories").insert({ id: slug, name, position: (count ?? 0) + 1 })
    check(inserted.error, { "23505": "Cette catégorie existe déjà." })
  })
}

export async function deleteCategory(id: string): Promise<FormState> {
  return run(async () => {
    const { error } = await requireSupabase().from("categories").delete().eq("id", id)
    check(error, { "23503": "Cette catégorie contient des produits. Déplacez-les d'abord." })
  })
}

// Ventes éclair ---------------------------------------------------------------

export async function saveFlashSale(id: string | null, form: FormData): Promise<FormState> {
  return run(async () => {
    const startsAt = date(form, "starts_at", "Début")
    const endsAt = date(form, "ends_at", "Fin")
    if (!startsAt || !endsAt) throw new FieldError("Indiquez le début et la fin de la vente.")
    checkPeriod(startsAt, endsAt)

    const productIds = [...new Set(form.getAll("product").filter((v): v is string => typeof v === "string"))]
    if (productIds.length === 0) throw new FieldError("Choisissez au moins un produit.")
    const items = productIds.map((product_id) => ({
      product_id,
      price: requiredInteger(form, `price:${product_id}`, "Prix éclair", 1),
    }))

    const { error } = await requireSupabase().rpc("save_flash_sale", {
      p_id: id,
      p_title: text(form, "title", "Nom", 80, true),
      p_starts_at: startsAt,
      p_ends_at: endsAt,
      p_active: checkbox(form, "active"),
      p_items: items,
    })
    check(error, { "23503": "Un des produits n'existe plus. Rechargez la page." })
    return "/admin/promotions"
  })
}

// Codes promo -----------------------------------------------------------------

export async function savePromoCode(previousCode: string | null, form: FormData): Promise<FormState> {
  return run(async () => {
    const code = previousCode ?? text(form, "code", "Code", 30, true).toUpperCase()
    if (!/^[A-Z0-9-]{3,30}$/.test(code)) {
      throw new FieldError("Code : 3 à 30 caractères, uniquement des lettres sans accent, des chiffres ou des tirets.")
    }
    const kind = text(form, "kind", "Type", 10) === "amount" ? "amount" : "percent"
    const startsAt = date(form, "starts_at", "Début")
    const endsAt = date(form, "ends_at", "Fin")
    checkPeriod(startsAt, endsAt)
    const row = {
      kind,
      value: requiredInteger(form, "value", "Réduction", 1, kind === "percent" ? 100 : undefined),
      min_total: integer(form, "min_total", "Achat minimum", 0) ?? 0,
      max_uses: integer(form, "max_uses", "Nombre d'utilisations", 1, 1_000_000),
      starts_at: startsAt,
      ends_at: endsAt,
      active: checkbox(form, "active"),
    }
    const supabase = requireSupabase()
    const { error } = previousCode
      ? await supabase.from("promo_codes").update(row).eq("code", code)
      : await supabase.from("promo_codes").insert({ ...row, code })
    check(error, { "23505": "Ce code existe déjà." })
    return "/admin/promotions"
  })
}

// Pop-up ----------------------------------------------------------------------

export async function savePopup(id: string | null, form: FormData): Promise<FormState> {
  return run(async () => {
    const startsAt = date(form, "starts_at", "Début")
    const endsAt = date(form, "ends_at", "Fin")
    checkPeriod(startsAt, endsAt)

    const link = text(form, "button_url", "Lien du bouton", 300)
    const buttonUrl = /^\/(?!\/)/.test(link) ? link : safeUrl(link)
    if (link && !buttonUrl) throw new FieldError("Le lien doit commencer par / ou https://")

    const row = {
      title: text(form, "title", "Titre", 80, true),
      message: text(form, "message", "Message", 400),
      image: images(form, "images", 1)[0] ?? "",
      button_label: text(form, "button_label", "Texte du bouton", 40),
      button_url: buttonUrl,
      promo_code: text(form, "promo_code", "Code promo", 30) || null,
      starts_at: startsAt,
      ends_at: endsAt,
      active: checkbox(form, "active"),
    }
    const supabase = requireSupabase()
    const messages = { "23503": "Ce code promo n'existe plus. Rechargez la page." }
    if (!id) {
      check((await supabase.from("popups").insert(row)).error, messages)
      return "/admin/promotions"
    }
    const { data: previous } = await supabase.from("popups").select("image").eq("id", id).maybeSingle()
    if (!previous) throw new FieldError(GONE)
    check((await supabase.from("popups").update(row).eq("id", id)).error, messages)
    if (previous.image !== row.image) await removeUnusedPhotos(supabase, [previous.image])
    return "/admin/promotions"
  })
}

export async function deletePromotion(kind: "vente" | "code" | "popup", id: string): Promise<FormState> {
  return run(async () => {
    const supabase = requireSupabase()
    if (kind === "vente") check((await supabase.from("flash_sales").delete().eq("id", id)).error)
    else if (kind === "code") check((await supabase.from("promo_codes").delete().eq("code", id)).error)
    else if (kind === "popup") {
      const { data, error } = await supabase.from("popups").delete().eq("id", id).select("image")
      check(error)
      await removeUnusedPhotos(supabase, [data?.[0]?.image ?? ""])
    }
    return "/admin/promotions"
  })
}
