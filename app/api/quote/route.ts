import { readOrderLines } from "@/lib/order-lines"
import { errorResponse, readJson, readText, RequestError } from "@/lib/request-validation"
import { getSupabase } from "@/lib/supabase/server"

/** Calcule la réduction d'un code promo sans enregistrer de commande. */
export async function POST(request: Request) {
  try {
    const body = await readJson(request)
    const p_items = readOrderLines(body.items)
    const p_code = readText(body.promoCode, "Code promo", 30)

    const supabase = getSupabase()
    if (!supabase) throw new RequestError("Les codes promo sont momentanément indisponibles.", 503)

    const { data, error } = await supabase.rpc("quote_order", { p_items, p_code })
    if (error?.code === "SY001") throw new RequestError(error.message)
    if (error) throw new Error(`Calcul impossible : ${error.message}`)

    return Response.json({ promoCode: data.promo_code, discount: data.discount, total: data.total })
  } catch (error) {
    return errorResponse(error)
  }
}
