import "server-only"
import { revalidatePath } from "next/cache"
import type { PostgrestError } from "@supabase/supabase-js"
import type { FormState } from "@/app/admin/actions"
import { requireAdmin } from "@/lib/admin/auth"
import { FieldError } from "@/lib/admin/fields"

export const GONE = "Cet élément n'existe plus. Revenez à la liste."

/** Vérifie l'accès, traduit les erreurs, puis met le site à jour. */
export async function run(action: () => Promise<string | void>): Promise<FormState> {
  await requireAdmin()
  try {
    const redirectTo = await action()
    revalidatePath("/", "layout")
    return { success: "Enregistré. Le site est à jour.", redirectTo: redirectTo ?? undefined }
  } catch (error) {
    if (error instanceof FieldError) return { error: error.message }
    console.error("Enregistrement impossible :", error)
    return { error: "L'enregistrement a échoué. Réessayez." }
  }
}

export function check(error: PostgrestError | null, messages: Record<string, string> = {}) {
  if (!error) return
  if (error.code === "SY001") throw new FieldError(error.message)
  if (messages[error.code]) throw new FieldError(messages[error.code])
  throw new Error(error.message)
}
