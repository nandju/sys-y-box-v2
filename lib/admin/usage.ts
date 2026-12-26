import "server-only"
import { cache } from "react"
import { requireSupabase } from "@/lib/admin/data"

const MB = 1024 * 1024

/** Limites Supabase par abonnement (supabase.com/pricing). */
export const plans = {
  free: { label: "Gratuit", database: 500 * MB, files: 1024 * MB },
  pro: { label: "Pro", database: 8 * 1024 * MB, files: 100 * 1024 * MB },
} as const

export type Plan = keyof typeof plans

export interface Gauge {
  label: string
  used: number
  limit: number
  percent: number
  level: "ok" | "warning" | "critical"
}

function gauge(label: string, used: number, limit: number): Gauge {
  const percent = (used / limit) * 100
  return { label, used, limit, percent, level: percent >= 90 ? "critical" : percent >= 70 ? "warning" : "ok" }
}

/** Espace utilisé. Renvoie null si la mesure échoue : le tableau de bord doit rester utilisable. */
export const getUsage = cache(async () => {
  const { data, error } = await requireSupabase().rpc("storage_usage")
  if (error) {
    console.error("Mesure de l'espace impossible (avez-vous lancé 04_contenu.sql ?) :", error.message)
    return null
  }
  const plan: Plan = data.plan === "pro" ? "pro" : "free"
  return {
    plan,
    fileCount: data.file_count as number,
    gauges: [
      gauge("Base de données", data.database, plans[plan].database),
      gauge("Photos", data.files, plans[plan].files),
    ],
  }
})

export function formatSize(bytes: number) {
  const mb = bytes / MB
  if (mb >= 1024) return `${(mb / 1024).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Go`
  return `${mb.toLocaleString("fr-FR", { maximumFractionDigits: mb < 10 ? 1 : 0 })} Mo`
}
