import "server-only"
import type { OrderStatus, RequestStatus } from "@/lib/admin/status"
import { getSupabase } from "@/lib/supabase/server"

export const PAGE_SIZE = 25

export interface Order {
  id: string
  order_number: string
  customer_name: string
  customer_phone: string
  customer_address: string
  notes: string
  items: { product_id: string; name: string; size: string; price: number; quantity: number; image: string }[]
  total: number
  discount: number
  promo_code: string | null
  status: OrderStatus
  created_at: string
}

export interface SpecialRequest {
  id: string
  customer_name: string
  customer_phone: string
  answers: Record<string, string>
  status: RequestStatus
  created_at: string
}

export interface Stats {
  new_orders: number
  in_progress: number
  month_orders: number
  month_total: number
  new_requests: number
}

export function requireSupabase() {
  const supabase = getSupabase()
  if (!supabase) throw new Error("SUPABASE_URL ou SUPABASE_SECRET_KEY manquant dans .env.local")
  return supabase
}

export async function getStats(): Promise<Stats> {
  const { data, error } = await requireSupabase().rpc("admin_stats")
  if (error) throw new Error(`Lecture des chiffres impossible : ${error.message}`)
  return data as Stats
}

export async function getOrders(page: number, status: OrderStatus | null, search: string) {
  let query = requireSupabase()
    .from("orders")
    .select("id, order_number, customer_name, customer_phone, customer_address, notes, items, total, discount, promo_code, status, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })

  if (status) query = query.eq("status", status)

  // On ne garde que lettres, chiffres, espaces et tirets : le reste a un sens spécial dans le filtre.
  const text = search.replace(/[^\p{L}\p{M}\p{N} -]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60)
  if (text) {
    const filters = [`customer_name.ilike.*${text}*`, `order_number.ilike.*${text}*`]
    const digits = text.replace(/\D/g, "")
    if (digits.length >= 4) filters.push(`customer_phone.ilike.*${digits}*`)
    query = query.or(filters.join(","))
  }

  const from = (page - 1) * PAGE_SIZE
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1)
  // PGRST103 : page au-delà de la dernière.
  if (error && error.code !== "PGRST103") throw new Error(`Lecture des commandes impossible : ${error.message}`)
  return { orders: (data ?? []) as Order[], count: count ?? 0 }
}

export async function getSpecialRequests(page: number) {
  const from = (page - 1) * PAGE_SIZE
  const { data, count, error } = await requireSupabase()
    .from("special_requests")
    .select("id, customer_name, customer_phone, answers, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1)
  if (error && error.code !== "PGRST103") throw new Error(`Lecture des demandes impossible : ${error.message}`)
  return { requests: (data ?? []) as SpecialRequest[], count: count ?? 0 }
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", {
    timeZone: "Africa/Abidjan",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export const readPage = (value: unknown) => Math.min(10_000, Math.max(1, Math.floor(Number(value)) || 1))

/** Valeur d'un champ date et heure (la Côte d'Ivoire est à l'heure UTC). */
export const toDateInput = (iso: string | null | undefined) => (iso ? new Date(iso).toISOString().slice(0, 16) : "")

/** Où en est une promotion par rapport à ses dates. */
export function promotionState(row: { active: boolean; starts_at: string | null; ends_at: string | null }) {
  const now = Date.now()
  if (!row.active) return { label: "Désactivé", className: "bg-[#E7E2DE] text-[#5F544C]" }
  if (row.ends_at && Date.parse(row.ends_at) <= now) return { label: "Terminé", className: "bg-[#E7E2DE] text-[#5F544C]" }
  if (row.starts_at && Date.parse(row.starts_at) > now) return { label: "Programmé", className: "bg-[#CFE3F1] text-[#1F4B69]" }
  return { label: "En cours", className: "bg-[#D3EBD6] text-[#1F5A2A]" }
}

export function formatPeriod(startsAt: string | null, endsAt: string | null) {
  if (startsAt && endsAt) return `Du ${formatDate(startsAt)} au ${formatDate(endsAt)}`
  if (startsAt) return `À partir du ${formatDate(startsAt)}`
  if (endsAt) return `Jusqu'au ${formatDate(endsAt)}`
  return "Sans limite de date"
}
