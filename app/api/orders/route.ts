import { randomInt } from "node:crypto"
import { revalidatePath } from "next/cache"
import { readOrderLines } from "@/lib/order-lines"
import {
  errorResponse,
  readJson,
  readPhone,
  readText,
  readUuid,
  RequestError,
} from "@/lib/request-validation"
import { checkSpam } from "@/lib/spam-guard"
import { getSupabase } from "@/lib/supabase/server"
import { formatPrice } from "@/lib/utils"

/** Exemple : SYS-261226-K7M2Q (sans 0, O, 1 ni I pour éviter les erreurs au téléphone). */
function generateOrderNumber(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, "")
  const code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join("")
  return `SYS-${date}-${code}`
}

/** Total affiché au client. La base refuse la commande s'il n'est plus exact. */
function readTotal(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 2_000_000_000) {
    throw new RequestError("Total invalide. Rechargez la page.")
  }
  return value
}

export async function POST(request: Request) {
  try {
    const body = await readJson(request)
    // Champ invisible : seul un robot le remplit.
    if (body.website) throw new RequestError("Demande invalide.")

    const requestId = readUuid(body.requestId)
    const phone = readPhone(body.phone)
    const order = {
      p_request_id: requestId,
      p_name: readText(body.name, "Nom", 120),
      p_phone: phone,
      p_address: readText(body.address, "Adresse", 300),
      p_notes: readText(body.notes, "Notes", 1000, false),
      p_items: readOrderLines(body.items),
      p_code: readText(body.promoCode, "Code promo", 30, false),
      p_expected_total: readTotal(body.expectedTotal),
    }

    const supabase = getSupabase()
    if (!supabase) {
      console.error("SUPABASE_URL ou SUPABASE_SECRET_KEY manquant dans .env.local")
      throw new RequestError("Les commandes sont momentanément indisponibles.", 503)
    }

    const findExisting = async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("order_number, total")
        .eq("request_id", requestId)
        .maybeSingle()
      if (error) throw new Error(`Lecture de la commande impossible : ${error.message}`)
      return data && { orderNumber: data.order_number as string, total: data.total as number }
    }

    // Double clic ou connexion coupée : on renvoie la commande déjà enregistrée.
    const existing = await findExisting()
    if (existing) return Response.json(existing)

    await checkSpam(supabase, "orders", phone)

    for (let attempt = 0; attempt < 3; attempt++) {
      const orderNumber = generateOrderNumber()
      const { data, error } = await supabase.rpc("place_order", { ...order, p_order_number: orderNumber })

      if (!error) {
        revalidatePath("/", "layout") // le stock affiché suit les commandes
        return Response.json({ orderNumber, total: data.total }, { status: 201 })
      }
      if (error.code === "SY001") throw new RequestError(error.message, 409)
      if (error.code === "SY002") {
        throw new RequestError(
          `Les prix ont changé : le nouveau total est de ${formatPrice(Number(error.message))}. Vérifiez puis confirmez à nouveau.`,
          409,
        )
      }
      if (error.code !== "23505") throw new Error(`Enregistrement impossible : ${error.message}`)

      const duplicate = await findExisting()
      if (duplicate) return Response.json(duplicate)
    }
    throw new Error("Aucun numéro de commande disponible")
  } catch (error) {
    return errorResponse(error)
  }
}
