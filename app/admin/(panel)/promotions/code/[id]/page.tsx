import Link from "next/link"
import { notFound } from "next/navigation"
import { deletePromotion, savePromoCode } from "@/app/admin/catalog-actions"
import { AdminForm } from "@/components/admin/admin-form"
import { Checkbox, Field, Select } from "@/components/admin/form-fields"
import { cardClass } from "@/components/admin/styles"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase, toDateInput } from "@/lib/admin/data"

export default async function PromoCodePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  // Les codes sont en majuscules : "nouveau" ne peut pas être un code existant.
  const isNew = id === "nouveau"
  const { data: promo, error } = isNew
    ? { data: null, error: null }
    : await requireSupabase().from("promo_codes").select("*").eq("code", id).maybeSingle()
  if (error) throw new Error(`Lecture du code impossible : ${error.message}`)
  if (!isNew && !promo) notFound()

  return (
    <div className="max-w-2xl">
      <Link href="/admin/promotions" className="text-sm underline">Retour aux promotions</Link>
      <h1 className="mb-4 mt-2 text-xl font-semibold">{promo ? `Code ${promo.code}` : "Nouveau code promo"}</h1>
      <div className={`${cardClass} p-5`}>
        <AdminForm
          action={savePromoCode.bind(null, isNew ? null : id)}
          onDelete={isNew ? undefined : deletePromotion.bind(null, "code", id)}
          deleteLabel="Supprimer ce code"
        >
          {isNew && (
            <Field label="Code *" name="code" required maxLength={30} autoCapitalize="characters" placeholder="NOEL20" />
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <Select label="Type de réduction" name="kind" defaultValue={promo?.kind ?? "percent"}>
              <option value="percent">Pourcentage (%)</option>
              <option value="amount">Montant fixe (FCFA)</option>
            </Select>
            <Field label="Réduction *" name="value" inputMode="numeric" required defaultValue={promo?.value} placeholder="20" />
            <Field label="Achat minimum (FCFA)" name="min_total" inputMode="numeric" defaultValue={promo?.min_total || ""} />
            <Field
              label="Utilisations maximum"
              name="max_uses"
              inputMode="numeric"
              defaultValue={promo?.max_uses ?? ""}
              hint="Tous clients confondus. Vide = illimité."
            />
            <Field label="Début" name="starts_at" type="datetime-local" defaultValue={toDateInput(promo?.starts_at)} />
            <Field label="Fin" name="ends_at" type="datetime-local" defaultValue={toDateInput(promo?.ends_at)} />
          </div>
          <Checkbox label="Code activé" name="active" defaultChecked={promo?.active ?? true} />
        </AdminForm>
      </div>
    </div>
  )
}
