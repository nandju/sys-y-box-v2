import { randomUUID } from "node:crypto"
import { getAdmin } from "@/lib/admin/auth"
import { BUCKET } from "@/lib/admin/photos"
import { getSupabase } from "@/lib/supabase/server"

const MAX_SIZE = 2 * 1024 * 1024

/** Reçoit une photo déjà réduite par le navigateur, toujours en JPEG. */
export async function POST(request: Request) {
  if (!(await getAdmin())) return Response.json({ error: "Reconnectez-vous." }, { status: 401 })
  const supabase = getSupabase()
  if (!supabase) return Response.json({ error: "Supabase n'est pas configuré." }, { status: 503 })

  if (Number(request.headers.get("content-length")) > MAX_SIZE) {
    return Response.json({ error: "Photo trop lourde." }, { status: 413 })
  }
  const bytes = new Uint8Array(await request.arrayBuffer())
  if (bytes.length > MAX_SIZE) return Response.json({ error: "Photo trop lourde." }, { status: 413 })
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return Response.json({ error: "Ce fichier n'est pas une photo valide." }, { status: 400 })
  }

  const path = `${randomUUID()}.jpg`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: "image/jpeg", cacheControl: "31536000" })
  if (error) {
    console.error("Envoi de la photo impossible :", error.message)
    return Response.json({ error: "La photo n'a pas été enregistrée. Réessayez." }, { status: 502 })
  }
  return Response.json({ url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl })
}
