import { notFound } from "next/navigation"
import { deleteContent, saveReview } from "@/app/admin/content-actions"
import { AdminForm } from "@/components/admin/admin-form"
import { Checkbox, Field, Select, TextArea } from "@/components/admin/form-fields"
import { FormPage } from "@/components/admin/form-page"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const isNew = id === "nouveau"
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound()
  const { data: review, error } = isNew
    ? { data: null, error: null }
    : await requireSupabase().from("reviews").select("*").eq("id", id).maybeSingle()
  if (error) throw new Error(`Lecture de l'avis impossible : ${error.message}`)
  if (!isNew && !review) notFound()

  return (
    <FormPage title={review ? `Avis de ${review.name}` : "Nouvel avis"}>
      <AdminForm
        action={saveReview.bind(null, isNew ? null : id)}
        onDelete={isNew ? undefined : deleteContent.bind(null, "avis", id)}
        deleteLabel="Supprimer cet avis"
      >
        <Field label="Nom du client *" name="name" defaultValue={review?.name} required maxLength={60} />
        <Field label="Précision" name="detail" defaultValue={review?.detail} maxLength={80} hint="Ville ou produit acheté, par exemple." />
        <TextArea label="Avis *" name="message" defaultValue={review?.message} rows={5} maxLength={600} />
        <Select label="Note" name="rating" defaultValue={String(review?.rating ?? "")}>
          <option value="">Sans note</option>
          {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} sur 5</option>)}
        </Select>
        <Checkbox label="Visible sur le site" name="active" defaultChecked={review?.active ?? true} />
      </AdminForm>
    </FormPage>
  )
}
