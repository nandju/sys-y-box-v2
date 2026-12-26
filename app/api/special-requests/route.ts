import { errorResponse, readJson, readPhone, readText, readUuid, RequestError } from "@/lib/request-validation"
import { checkSpam } from "@/lib/spam-guard"
import { QUESTIONS } from "@/lib/special-request"
import { getSupabase } from "@/lib/supabase/server"

function readAnswers(value: unknown): Record<string, string> {
  const answers = (value && typeof value === "object" ? value : {}) as Record<string, unknown>
  return Object.fromEntries(
    QUESTIONS.map((question) => {
      const answer = question.options.find((option) => option === answers[question.id])
      if (!answer) throw new RequestError(`Merci de répondre à la question « ${question.label} »`)
      return [question.id, answer]
    }),
  )
}

export async function POST(request: Request) {
  try {
    const body = await readJson(request)
    if (body.website) throw new RequestError("Demande invalide.")

    const row = {
      request_id: readUuid(body.requestId),
      customer_name: readText(body.name, "Nom", 120),
      customer_phone: readPhone(body.phone),
      answers: readAnswers(body.answers),
    }

    const supabase = getSupabase()
    if (!supabase) {
      console.error("SUPABASE_URL ou SUPABASE_SECRET_KEY manquant dans .env.local")
      throw new RequestError("Les demandes sont momentanément indisponibles.", 503)
    }

    await checkSpam(supabase, "special_requests", row.customer_phone)
    const { error } = await supabase.from("special_requests").insert(row)
    // 23505 : la même demande a déjà été enregistrée (double clic), tout va bien.
    if (error && error.code !== "23505") throw new Error(`Enregistrement impossible : ${error.message}`)

    return Response.json({ success: true }, { status: 201 })
  } catch (error) {
    return errorResponse(error)
  }
}
