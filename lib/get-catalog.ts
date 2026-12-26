import "server-only"
import { cache } from "react"
import type { Catalog, FlashPrice, ProductDetails } from "@/lib/catalog"
import { getSupabase } from "@/lib/supabase/server"

const time = (value: string | null) => (value ? Date.parse(value) : null)

function requireClient() {
  const supabase = getSupabase()
  if (!supabase) throw new Error("SUPABASE_URL ou SUPABASE_SECRET_KEY manquant dans .env.local")
  return supabase
}

/**
 * Catalogue public. En cas de panne on lève une erreur : Next.js garde alors
 * la dernière page correcte en ligne au lieu d'afficher une boutique vide.
 */
export async function getCatalog(): Promise<Catalog> {
  const supabase = requireClient()
  const now = new Date()
  const [products, categories, sales, popups] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, tagline, description, price, original_price, images, sizes, badge, category_id, stock")
      .eq("active", true)
      .order("position")
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("id, name").order("position").order("name"),
    supabase
      .from("flash_sales")
      .select("starts_at, ends_at, flash_sale_items (product_id, price)")
      .eq("active", true)
      .gt("ends_at", now.toISOString()),
    supabase
      .from("popups")
      .select(
        "id, title, message, image, button_label, button_url, starts_at, ends_at, promo_codes (code, active, starts_at, ends_at, uses, max_uses)",
      )
      .eq("active", true)
      .order("created_at", { ascending: false }),
  ])

  const error = products.error ?? categories.error ?? sales.error ?? popups.error
  if (error) {
    throw new Error(`Lecture du catalogue impossible (avez-vous lancé 03_catalogue_promotions.sql ?) : ${error.message}`)
  }

  const flashes = new Map<string, FlashPrice[]>()
  for (const sale of sales.data ?? []) {
    for (const item of sale.flash_sale_items) {
      const list = flashes.get(item.product_id) ?? []
      list.push({ price: item.price, startsAt: Date.parse(sale.starts_at), endsAt: Date.parse(sale.ends_at) })
      flashes.set(item.product_id, list)
    }
  }

  return {
    now: now.getTime(),
    categories: categories.data ?? [],
    products: (products.data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      price: p.price,
      originalPrice: p.original_price,
      images: p.images,
      sizes: p.sizes,
      badge: p.badge,
      categoryId: p.category_id,
      stock: p.stock,
      flashes: flashes.get(p.id) ?? [],
    })),
    popups: (popups.data ?? []).map((p) => {
      // Un seul code est lié, mais le type généré par défaut est une liste.
      const promo = [p.promo_codes].flat()[0]
      // On n'annonce jamais un code qui serait refusé à la commande.
      const promoIsValid =
        promo?.active &&
        (!promo.starts_at || Date.parse(promo.starts_at) <= now.getTime()) &&
        (!promo.ends_at || Date.parse(promo.ends_at) > now.getTime()) &&
        (promo.max_uses === null || promo.uses < promo.max_uses)
      return {
        id: p.id,
        title: p.title,
        message: p.message,
        image: p.image,
        buttonLabel: p.button_label,
        buttonUrl: p.button_url,
        promoCode: promoIsValid ? promo.code : "",
        startsAt: time(p.starts_at),
        endsAt: time(p.ends_at),
      }
    }),
  }
}

export const getProductDetails = cache(async (id: string) => {
  const { data, error } = await requireClient()
    .from("products")
    .select("name, description, images, details, how_to_use, ingredients, delivery")
    .eq("id", id)
    .eq("active", true)
    .maybeSingle()
  if (error) throw new Error(`Lecture du produit impossible : ${error.message}`)
  if (!data) return null

  const details: ProductDetails = {
    details: data.details,
    howToUse: data.how_to_use,
    ingredients: data.ingredients,
    delivery: data.delivery,
  }
  return { name: data.name as string, description: data.description as string, image: data.images[0] as string | undefined, details }
})
