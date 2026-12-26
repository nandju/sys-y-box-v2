import { randomInt } from "node:crypto"
import { getProductById } from "@/lib/products"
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

interface OrderLine {
  product_id: string
  name: string
  size: string
  price: number
  quantity: number
  image: string
}

const MAX_LINES = 50
const MAX_QUANTITY = 99

/** Les prix viennent toujours du catalogue, jamais du navigateur du client. */
function readItems(value: unknown): OrderLine[] {
  if (!Array.isArray(value) || value.length === 0) throw new RequestError("Votre panier est vide.")
  if (value.length > MAX_LINES) throw new RequestError("Votre panier contient trop d'articles.")

  return value.map((entry: unknown) => {
    const line = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>
    const product = typeof line.id === "string" ? getProductById(line.id) : undefined
    if (!product) throw new RequestError("Un article de votre panier n'est plus disponible.")

    const size = product.sizes.find((s) => s === line.size)
    if (!size) throw new RequestError(`${product.name} : la taille choisie n'est pas disponible.`)

    const quantity = line.quantity
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw new RequestError(`${product.name} : quantité invalide.`)
    }

    return {
      product_id: product.id,
      name: product.name,
      size,
      price: product.price,
      quantity,
      image: product.image,
    }
  })
}

/** Exemple : SYS-261226-K7M2Q (sans 0, O, 1 ni I pour éviter les erreurs au téléphone). */
function generateOrderNumber(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, "")
  const code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join("")
  return `SYS-${date}-${code}`
}

export async function POST(request: Request) {
  try {
    const body = await readJson(request)
    // Champ invisible : seul un robot le remplit.
    if (body.website) throw new RequestError("Demande invalide.")

    const requestId = readUuid(body.requestId)
    const order = {
      request_id: requestId,
      customer_name: readText(body.name, "Nom", 120),
      customer_phone: readPhone(body.phone),
      customer_address: readText(body.address, "Adresse", 300),
      notes: readText(body.notes, "Notes", 1000, false),
      items: readItems(body.items),
    }
    const total = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0)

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

    await checkSpam(supabase, "orders", order.customer_phone)

    for (let attempt = 0; attempt < 3; attempt++) {
      const orderNumber = generateOrderNumber()
      const { error } = await supabase
        .from("orders")
        .insert({ ...order, total, order_number: orderNumber })

      if (!error) return Response.json({ orderNumber, total }, { status: 201 })
      if (error.code !== "23505") throw new Error(`Enregistrement impossible : ${error.message}`)

      const duplicate = await findExisting()
      if (duplicate) return Response.json(duplicate)
    }
    throw new Error("Aucun numéro de commande disponible")
  } catch (error) {
    return errorResponse(error)
  }
}
