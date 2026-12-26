import "server-only"
import { safeUrl } from "@/lib/settings"

/** Erreur de saisie, affichée telle quelle dans le formulaire. */
export class FieldError extends Error {}

export const text = (form: FormData, name: string, label: string, max: number, required = false): string => {
  const raw = form.get(name)
  const value = typeof raw === "string" ? raw.trim().replace(/\r\n/g, "\n") : ""
  if (required && !value) throw new FieldError(`${label} : ce champ est obligatoire.`)
  if (value.length > max) throw new FieldError(`${label} : ${max} caractères maximum.`)
  return value
}

/** Accepte "25 000". Renvoie null si le champ est vide. */
export const integer = (form: FormData, name: string, label: string, min: number, max = 100_000_000): number | null => {
  const value = text(form, name, label, 20).replace(/[\s\u00A0\u202F]/g, "")
  if (!value) return null
  const number = Number(value)
  if (!/^\d+$/.test(value) || number < min || number > max) {
    throw new FieldError(`${label} : entrez un nombre entier${min > 0 ? ` à partir de ${min}` : ""}${max < 100_000_000 ? `, ${max} maximum` : ""}.`)
  }
  return number
}

export const requiredInteger = (form: FormData, name: string, label: string, min: number, max?: number): number => {
  const value = integer(form, name, label, min, max)
  if (value === null) throw new FieldError(`${label} : ce champ est obligatoire.`)
  return value
}

export const checkbox = (form: FormData, name: string) => form.get(name) === "on"

/** Champ date et heure. La Côte d'Ivoire est à l'heure UTC, d'où le "Z". */
export const date = (form: FormData, name: string, label: string): string | null => {
  const value = text(form, name, label, 30)
  if (!value) return null
  const parsed = new Date(`${value.slice(0, 16)}Z`)
  if (Number.isNaN(parsed.getTime())) throw new FieldError(`${label} : date invalide.`)
  return parsed.toISOString()
}

export function checkPeriod(startsAt: string | null, endsAt: string | null) {
  if (startsAt && endsAt && endsAt <= startsAt) throw new FieldError("La fin doit être après le début.")
}

/** Photos du site (/image/...) ou envoyées dans le dossier Supabase "photos". */
export function images(form: FormData, name: string, max: number): string[] {
  const prefix = `${(process.env.SUPABASE_URL ?? "").replace(/\/+$/, "")}/storage/v1/object/public/photos/`
  const values = [...new Set(form.getAll(name).filter((v): v is string => typeof v === "string" && v !== ""))]
  if (values.length > max) throw new FieldError(`${max} photos maximum.`)
  if (values.some((v) => v.length > 500 || !(v.startsWith("/image/") || v.startsWith(prefix)))) {
    throw new FieldError("Une des photos n'est pas valide.")
  }
  return values
}

export const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)

/** Lien vers une page du site (/shop) ou vers un autre site (https://...). */
export function link(form: FormData, name: string, label: string): string {
  const value = text(form, name, label, 300)
  const url = /^\/(?![/\\])/.test(value) ? value : safeUrl(value)
  if (value && !url) throw new FieldError("Le lien doit commencer par / ou https://")
  return url
}
