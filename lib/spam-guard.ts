import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"
import { RequestError } from "@/lib/request-validation"

const MAX_PER_PHONE = 5
const WINDOW_MINUTES = 10

/** Bloque un même numéro qui envoie trop de demandes en peu de temps. */
export async function checkSpam(
  supabase: SupabaseClient,
  table: "orders" | "special_requests",
  phone: string,
) {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString()
  const { count, error } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("customer_phone", phone)
    .gte("created_at", since)

  if (error) throw new Error(`Contrôle anti-spam impossible : ${error.message}`)
  if ((count ?? 0) >= MAX_PER_PHONE) {
    throw new RequestError("Trop de demandes avec ce numéro. Réessayez dans quelques minutes.", 429)
  }
}
