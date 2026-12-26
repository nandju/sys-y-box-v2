import { notFound } from "next/navigation"
import { deleteContent, saveBanner } from "@/app/admin/content-actions"
import { AdminForm } from "@/components/admin/admin-form"
import { Checkbox, Field } from "@/components/admin/form-fields"
import { FormPage } from "@/components/admin/form-page"
import { PhotoField } from "@/components/admin/photo-field"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"
import sitePhotos from "@/lib/admin/site-photos.json"

export default async function BannerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const isNew = id === "nouveau"
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound()
  const { data: banner, error } = isNew
    ? { data: null, error: null }
    : await requireSupabase().from("banners").select("*").eq("id", id).maybeSingle()
  if (error) throw new Error(`Lecture de la bannière impossible : ${error.message}`)
  if (!isNew && !banner) notFound()

  return (
    <FormPage title={banner?.title ?? "Nouvelle bannière"}>
      <AdminForm
        action={saveBanner.bind(null, isNew ? null : id)}
        onDelete={isNew ? undefined : deleteContent.bind(null, "banniere", id)}
        deleteLabel="Supprimer cette bannière"
      >
        <Field label="Titre *" name="title" defaultValue={banner?.title} required maxLength={60} />
        <Field label="Texte" name="message" defaultValue={banner?.message} maxLength={140} />
        <PhotoField initial={banner ? [banner.image] : []} max={1} sitePhotos={sitePhotos} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Texte du bouton *" name="button_label" defaultValue={banner?.button_label ?? "Découvrir"} required maxLength={30} />
          <Field
            label="Lien du bouton *"
            name="button_url"
            defaultValue={banner?.button_url ?? "/shop"}
            required
            hint="/shop?category=promos ouvre les promotions."
          />
        </div>
        <Field
          label="Ordre d'affichage"
          name="position"
          inputMode="numeric"
          defaultValue={banner?.position ?? 0}
          hint="Les plus petits numéros s'affichent en premier."
        />
        <Checkbox label="Visible sur le site" name="active" defaultChecked={banner?.active ?? true} />
      </AdminForm>
    </FormPage>
  )
}
