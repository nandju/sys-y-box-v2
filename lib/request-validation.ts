import "server-only"

const MAX_BODY_LENGTH = 20_000
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Erreur dont le message peut être montré au client. */
export class RequestError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message)
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text()
  if (text.length > MAX_BODY_LENGTH) throw new RequestError("Demande trop volumineuse.", 413)
  try {
    const body: unknown = JSON.parse(text)
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>
  } catch {
    // géré juste après
  }
  throw new RequestError("Demande invalide.")
}

export function readText(value: unknown, label: string, max: number, required = true): string {
  const text = typeof value === "string" ? value.trim() : ""
  if (required && !text) throw new RequestError(`${label} : ce champ est obligatoire.`)
  if (text.length > max) throw new RequestError(`${label} : ${max} caractères maximum.`)
  return text
}

/** Garde les chiffres et le + éventuel, pour retrouver facilement un client. */
export function readPhone(value: unknown): string {
  const raw = readText(value, "Téléphone", 40)
  const digits = raw.replace(/\D/g, "")
  if (digits.length < 8 || digits.length > 15) throw new RequestError("Numéro de téléphone invalide.")
  return raw.startsWith("+") ? `+${digits}` : digits
}

export function readUuid(value: unknown): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new RequestError("Demande invalide.")
  return value.toLowerCase()
}

export function errorResponse(error: unknown): Response {
  if (error instanceof RequestError) {
    return Response.json({ error: error.message }, { status: error.status })
  }
  console.error("Erreur serveur :", error)
  return Response.json(
    { error: "Une erreur est survenue. Rien n'a été enregistré, veuillez réessayer." },
    { status: 500 },
  )
}
