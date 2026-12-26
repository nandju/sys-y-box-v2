import { saveTexts } from "@/app/admin/content-actions"
import { AdminForm } from "@/components/admin/admin-form"
import { Field, TextArea } from "@/components/admin/form-fields"
import { FormPage } from "@/components/admin/form-page"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"
import { contentFields, contentGroups, mergeContent } from "@/lib/content"

export default async function TextsPage() {
  await requireAdmin()
  const { data, error } = await requireSupabase().from("site_settings").select("content").eq("id", 1).maybeSingle()
  if (error) throw new Error(`Lecture des textes impossible : ${error.message}`)
  const content = mergeContent(data?.content)

  return (
    <FormPage title="Textes du site">
      <AdminForm action={saveTexts}>
        {Object.entries(contentGroups).map(([title, group]) => (
          <fieldset key={title} className="space-y-4 border-b border-[#E8E0D6] pb-6">
            <legend className="mb-3 font-semibold">{title}</legend>
            {contentFields
              .filter(({ key }) => key in group)
              .map(({ key, label, max, multiline, optional }) =>
                multiline ? (
                  <TextArea key={key} label={label} name={key} defaultValue={content[key]} maxLength={max} />
                ) : (
                  <Field
                    key={key}
                    label={label}
                    name={key}
                    defaultValue={content[key]}
                    maxLength={max}
                    required={!optional}
                    hint={optional ? "Laissez vide pour ne rien afficher." : undefined}
                  />
                ),
              )}
          </fieldset>
        ))}
      </AdminForm>
    </FormPage>
  )
}
