import { notFound } from "next/navigation"
import { savePage } from "@/app/admin/content-actions"
import { AdminForm } from "@/components/admin/admin-form"
import { Checkbox, Field, TextArea } from "@/components/admin/form-fields"
import { FormPage } from "@/components/admin/form-page"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"

export default async function InfoPageForm({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const { data: page, error } = await requireSupabase().from("pages").select("*").eq("slug", id).maybeSingle()
  if (error) throw new Error(`Lecture de la page impossible : ${error.message}`)
  if (!page) notFound()

  return (
    <FormPage title={page.title}>
      <AdminForm action={savePage.bind(null, id)}>
        <Field label="Titre *" name="title" defaultValue={page.title} required maxLength={80} />
        <TextArea label="Contenu" name="body" defaultValue={page.body} rows={16} maxLength={20000} />
        <p className="text-sm text-[#6B5648]">
          Laissez une ligne vide entre deux paragraphes. Pour un sous-titre, commencez la ligne par #.
        </p>
        <Checkbox label="Publier cette page" name="active" defaultChecked={page.active} />
      </AdminForm>
    </FormPage>
  )
}
