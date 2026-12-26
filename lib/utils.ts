import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** 25000 → "25 000 FCFA", identique sur le serveur et dans tous les navigateurs. */
export function formatPrice(amount: number) {
  return `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0")} FCFA`
}

/** Comme crypto.randomUUID(), mais marche aussi en http (test sur téléphone via 192.168.x.x). */
export function createUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
