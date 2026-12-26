import { getAdmin } from "@/lib/admin/auth"
import { getSupabase } from "@/lib/supabase/server"

/** Interrogée régulièrement par le tableau de bord pour signaler les nouveautés. */
export async function GET() {
  if (!(await getAdmin())) return Response.json({ error: "Non connecté" }, { status: 401 })
  const supabase = getSupabase()
  if (!supabase) return Response.json({ error: "Supabase non configuré" }, { status: 503 })

  const latest = (table: "orders" | "special_requests") =>
    supabase.from(table).select("id, created_at").order("created_at", { ascending: false }).limit(1).maybeSingle()
  const [order, request] = await Promise.all([latest("orders"), latest("special_requests")])
  if (order.error || request.error) return Response.json({ error: "Lecture impossible" }, { status: 502 })

  return Response.json(
    { order: order.data?.created_at ?? "", request: request.data?.created_at ?? "" },
    { headers: { "Cache-Control": "no-store" } },
  )
}
