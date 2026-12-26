import "server-only"
import { RequestError } from "@/lib/request-validation"

const MAX_LINES = 50
const MAX_QUANTITY = 99

/** Vérifie la forme du panier. Prix, tailles et stock sont contrôlés par la base de données. */
export function readOrderLines(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) throw new RequestError("Votre panier est vide.")
  if (value.length > MAX_LINES) throw new RequestError("Votre panier contient trop d'articles.")

  return value.map((entry: unknown) => {
    const { id, size, quantity } = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>
    if (typeof id !== "string" || typeof size !== "string") throw new RequestError("Article invalide.")
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw new RequestError("Quantité invalide.")
    }
    return { id, size, quantity }
  })
}
