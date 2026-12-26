import "server-only"
import { createClient } from "@supabase/supabase-js"

/** Client Supabase réservé au serveur. Renvoie null si .env.local n'est pas rempli. */
export function getSupabase() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY
  if (!url || !key) return null

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
