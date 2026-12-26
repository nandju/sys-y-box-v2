import Link from "next/link"
import { notFound } from "next/navigation"
import { deletePromotion, savePopup } from "@/app/admin/catalog-actions"
import { AdminForm } from "@/components/admin/admin-form"
import { Checkbox, Field, Select, TextArea } from "@/components/admin/form-fields"
import { PhotoField } from "@/components/admin/photo-field"
import { cardClass } from "@/components/admin/styles"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase, toDateInput } from "@/lib/admin/data"
import sitePhotos from "@/lib/admin/site-photos.json"

export default async function PopupPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const isNew = id === "nouveau"
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound()
  const supabase = requireSupabase()
  const [popup, codes] = await Promise.all([
    isNew ? { data: null, error: null } : supabase.from("popups").select("*").eq("id", id).maybeSingle(),
    supabase.from("promo_codes").select("code").order("code"),
  ])
  const error = popup.error ?? codes.error
  if (error) throw new Error(`Lecture du pop-up impossible : ${error.message}`)
  if (!isNew && !popup.data) notFound()
  const p = popup.data

  return (
    <div className="max-w-2xl">
      <Link href="/admin/promotions" className="text-sm underline">Retour aux promotions</Link>
      <h1 className="mb-4 mt-2 text-xl font-semibold">{p ? p.title : "Nouveau pop-up"}</h1>
      <div className={`${cardClass} p-5`}>
        <AdminForm
          action={savePopup.bind(null, isNew ? null : id)}
          onDelete={isNew ? undefined : deletePromotion.bind(null, "popup", id)}
          deleteLabel="Supprimer ce pop-up"
        >
          <Field label="Titre *" name="title" defaultValue={p?.title} required maxLength={80} placeholder="Grosse promotion !" />
          <TextArea label="Message" name="message" defaultValue={p?.message} />
          <PhotoField initial={p?.image ? [p.image] : []} max={1} sitePhotos={sitePhotos} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Texte du bouton" name="button_label" defaultValue={p?.button_label ?? "Voir la boutique"} maxLength={40} />
            <Field
              label="Lien du bouton"
              name="button_url"
              defaultValue={p?.button_url ?? "/shop"}
              hint="/shop?category=promos ouvre les promotions."
            />
            <Field label="Début" name="starts_at" type="datetime-local" defaultValue={toDateInput(p?.starts_at)} />
            <Field label="Fin" name="ends_at" type="datetime-local" defaultValue={toDateInput(p?.ends_at)} />
          </div>
          <Select label="Code promo affiché" name="promo_code" defaultValue={p?.promo_code ?? ""}>
            <option value="">Aucun</option>
            {(codes.data ?? []).map(({ code }) => <option key={code} value={code}>{code}</option>)}
          </Select>
          <Checkbox label="Pop-up activé" name="active" defaultChecked={p?.active ?? true} />
        </AdminForm>
      </div>
    </div>
  )
}
