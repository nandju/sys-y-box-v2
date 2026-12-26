import { getSupabase } from "@/lib/supabase/server"

/**
 * Appelée chaque jour par Vercel (voir vercel.json). Une petite requête évite que
 * Supabase mette le projet gratuit en pause après une semaine sans activité.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Non autorisé" }, { status: 401 })
  }
  const supabase = getSupabase()
  if (!supabase) return Response.json({ error: "Supabase non configuré" }, { status: 503 })

  // La requête sert aussi à effacer les anciens essais de connexion ratés.
  const { error } = await supabase
    .from("login_failures")
    .delete()
    .lt("created_at", new Date(Date.now() - 86_400_000).toISOString())
  if (error) {
    console.error("Appel quotidien en échec :", error.message)
    return Response.json({ error: "Base de données inaccessible" }, { status: 502 })
  }
  return Response.json({ ok: true })
}
