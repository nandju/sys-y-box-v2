import "server-only"
import { createHmac, scrypt, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"

const COOKIE = "sysybox-admin"
const SESSION_DAYS = 7

interface Account {
  email: string
  salt: string
  hash: string
}

/** Accès préenregistrés par "pnpm admin:acces" dans ADMIN_USERS. */
function getAccounts(): Account[] {
  return (process.env.ADMIN_USERS ?? "")
    .split(",")
    .map((entry) => entry.trim().split(":"))
    .filter((parts) => parts.length === 3 && parts.every(Boolean))
    .map(([email, salt, hash]) => ({ email, salt, hash }))
}

function getSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET ?? ""
  return secret.length >= 32 ? secret : null
}

export const isAdminConfigured = () => getAccounts().length > 0 && getSecret() !== null

function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b)
}

function hashPassword(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 32, (error, key) => (error ? reject(error) : resolve(key))),
  )
}

/** L'empreinte du mot de passe entre dans la signature : le changer déconnecte tous les appareils. */
function sign(payload: string, account: Account, secret: string): Buffer {
  return createHmac("sha256", secret).update(`${payload}.${account.hash}`).digest()
}

export async function verifyCredentials(email: string, password: string): Promise<string | null> {
  const account = getAccounts().find((a) => a.email === email.trim().toLowerCase())
  // Même durée de calcul si l'e-mail est inconnu, pour ne pas révéler quels accès existent.
  const computed = await hashPassword(password.slice(0, 200), account?.salt ?? "inconnu")
  return account && safeEqual(computed, Buffer.from(account.hash, "base64url")) ? account.email : null
}

export async function startSession(email: string) {
  const secret = getSecret()
  const account = getAccounts().find((a) => a.email === email)
  if (!secret || !account) throw new Error("Accès administrateur non configuré")

  const expires = Date.now() + SESSION_DAYS * 86_400_000
  const payload = Buffer.from(JSON.stringify({ email, expires })).toString("base64url")
  const token = `${payload}.${sign(payload, account, secret).toString("base64url")}`

  ;(await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  })
}

export async function endSession() {
  ;(await cookies()).delete(COOKIE)
}

/** E-mail de la personne connectée, ou null. */
export const getAdmin = cache(async (): Promise<string | null> => {
  const token = (await cookies()).get(COOKIE)?.value
  const secret = getSecret()
  if (!token || !secret) return null

  const [payload, signature] = token.split(".")
  if (!payload || !signature) return null
  try {
    const { email, expires } = JSON.parse(Buffer.from(payload, "base64url").toString())
    const account = getAccounts().find((a) => a.email === email)
    if (!account || typeof expires !== "number" || expires < Date.now()) return null
    return safeEqual(sign(payload, account, secret), Buffer.from(signature, "base64url")) ? account.email : null
  } catch {
    return null
  }
})

/** À appeler dans chaque page et chaque action du tableau de bord. */
export async function requireAdmin(): Promise<string> {
  return (await getAdmin()) ?? redirect("/admin/login")
}
