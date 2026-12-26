"use server"

import { headers } from "next/headers"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { endSession, isAdminConfigured, requireAdmin, startSession, verifyCredentials } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"
import { isOrderStatus, isRequestStatus } from "@/lib/admin/status"
import { normalizeWhatsapp, safeUrl } from "@/lib/settings"
import { getSupabase } from "@/lib/supabase/server"

export interface FormState {
  error?: string
  success?: string
  /** Page à ouvrir après un enregistrement réussi */
  redirectTo?: string
}

const MAX_FAILURES = 8
const WINDOW_MINUTES = 15

const field = (form: FormData, name: string) => {
  const value = form.get(name)
  return typeof value === "string" ? value.trim() : ""
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  if (!isAdminConfigured()) return { error: "Aucun accès enregistré. Lancez « pnpm admin:acces »." }

  const supabase = getSupabase()
  if (!supabase) return { error: "Supabase n'est pas configuré dans .env.local." }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim().slice(0, 64) || "local"
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString()
  const { count, error } = await supabase
    .from("login_failures")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("created_at", since)
  if (error) {
    console.error("Contrôle des connexions impossible :", error.message)
    return { error: "Base de données inaccessible. Avez-vous lancé 02_tableau_de_bord.sql ?" }
  }
  if ((count ?? 0) >= MAX_FAILURES) {
    return { error: `Trop d'essais. Réessayez dans ${WINDOW_MINUTES} minutes.` }
  }

  const password = form.get("password")
  const email = await verifyCredentials(field(form, "email"), typeof password === "string" ? password.trim() : "")
  if (!email) {
    await supabase.from("login_failures").insert({ ip })
    return { error: "E-mail ou mot de passe incorrect." }
  }

  await supabase
    .from("login_failures")
    .delete()
    .or(`ip.eq."${ip.replace(/["\\]/g, "")}",created_at.lt.${new Date(Date.now() - 86_400_000).toISOString()}`)
  await startSession(email)
  redirect("/admin")
}

export async function logout() {
  await endSession()
  redirect("/admin/login")
}

type Table = "orders" | "special_requests"
const isTable = (value: unknown): value is Table => value === "orders" || value === "special_requests"

export async function updateStatus(table: Table, id: string, status: string): Promise<FormState> {
  await requireAdmin()
  const valid = table === "orders" ? isOrderStatus(status) : isTable(table) && isRequestStatus(status)
  if (!valid) return { error: "Statut inconnu." }

  const supabase = requireSupabase()
  // Pour une commande, la base remet aussi les articles en stock si elle est annulée.
  const { error } =
    table === "orders"
      ? await supabase.rpc("set_order_status", { p_id: id, p_status: status })
      : await supabase.from(table).update({ status }).eq("id", id)
  if (error) {
    if (error.code === "SY001") return { error: error.message }
    console.error("Changement de statut impossible :", error.message)
    return { error: "Le statut n'a pas été enregistré. Réessayez." }
  }
  revalidatePath("/", "layout")
  return {}
}

export async function deleteEntry(table: Table, id: string): Promise<FormState> {
  await requireAdmin()
  if (!isTable(table)) return { error: "Demande invalide." }

  const supabase = requireSupabase()
  const { error } =
    table === "orders"
      ? await supabase.rpc("delete_order", { p_id: id })
      : await supabase.from(table).delete().eq("id", id)
  if (error) {
    console.error("Suppression impossible :", error.message)
    return { error: "La suppression a échoué. Réessayez." }
  }
  revalidatePath("/", "layout")
  return {}
}

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin()
  const whatsapp = field(form, "whatsapp")
  const instagram = field(form, "instagram")
  const facebook = field(form, "facebook")

  if (whatsapp && !normalizeWhatsapp(whatsapp)) {
    return { error: "Numéro WhatsApp invalide. Exemple : 07 08 09 10 11 ou +225 07 08 09 10 11." }
  }
  if (instagram && !safeUrl(instagram)) return { error: "Le lien Instagram doit commencer par https://" }
  if (facebook && !safeUrl(facebook)) return { error: "Le lien Facebook doit commencer par https://" }

  const { error } = await requireSupabase()
    .from("site_settings")
    .upsert({ id: 1, whatsapp_number: whatsapp, instagram_url: instagram, facebook_url: facebook })
  if (error) {
    console.error("Enregistrement des réglages impossible :", error.message)
    return { error: "Les réglages n'ont pas été enregistrés. Réessayez." }
  }

  revalidatePath("/", "layout") // le site public est mis à jour tout de suite
  return { success: "Réglages enregistrés. Le site est à jour." }
}
