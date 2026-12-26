// Crée ou modifie un accès au tableau de bord : pnpm admin:acces
// Pour retirer un accès : pnpm admin:acces --retirer adresse@exemple.com
import { randomBytes, scryptSync } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { createInterface } from "node:readline/promises"

const FILE = ".env.local"
const EMAIL = /^[^\s@:,"']+@[^\s@:,"']+\.[^\s@:,"']+$/

let content = existsSync(FILE) ? readFileSync(FILE, "utf8") : ""

const read = (key) => content.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "") ?? ""
const write = (key, value) => {
  const line = `${key}=${value}`
  const pattern = new RegExp(`^${key}=.*$`, "m")
  content = pattern.test(content) ? content.replace(pattern, () => line) : `${content.trimEnd()}\n${line}\n`.trimStart()
}

function stop(message) {
  console.error(`\n${message}\n`)
  process.exit(1)
}

const users = new Map(
  read("ADMIN_USERS").split(",").filter(Boolean).map((entry) => [entry.split(":")[0], entry]),
)

if (process.argv[2] === "--retirer") {
  const email = (process.argv[3] ?? "").trim().toLowerCase()
  if (!users.delete(email)) stop(`Aucun accès trouvé pour « ${email} ».`)
  write("ADMIN_USERS", [...users.values()].join(","))
  writeFileSync(FILE, content)
  console.log(`\nAccès retiré pour ${email}. Relancez pnpm dev.\n`)
  process.exit(0)
}

const prompt = createInterface({ input: process.stdin, output: process.stdout })
const lines = prompt[Symbol.asyncIterator]()
const ask = async (question) => {
  process.stdout.write(question)
  return ((await lines.next()).value ?? "").trim()
}

const email = (await ask("\nE-mail de connexion : ")).toLowerCase()
if (!EMAIL.test(email)) stop("Cette adresse e-mail n'est pas valide.")

const typed = await ask("Mot de passe (12 caractères minimum, ou Entrée pour en créer un) : ")
if (typed && typed.length < 12) stop("Mot de passe trop court : 12 caractères minimum.")
if (typed.length > 200) stop("Mot de passe trop long.")
const password = typed || randomBytes(12).toString("base64url")
prompt.close()

// Seule une empreinte est enregistrée : le mot de passe ne peut pas être relu dans le fichier.
const salt = randomBytes(16).toString("base64url")
const hash = scryptSync(password, salt, 32).toString("base64url")
const existed = users.has(email)
users.set(email, `${email}:${salt}:${hash}`)

write("ADMIN_USERS", [...users.values()].join(","))
if (read("ADMIN_SESSION_SECRET").length < 32) write("ADMIN_SESSION_SECRET", randomBytes(32).toString("base64url"))
writeFileSync(FILE, content)

console.log(`\nAccès ${existed ? "modifié" : "créé"} pour ${email}.`)
if (!typed) console.log(`Mot de passe à noter maintenant, il ne sera plus affiché : ${password}`)
console.log("Relancez pnpm dev, puis ouvrez http://localhost:3000/admin\n")
