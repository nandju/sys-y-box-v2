import Link from "next/link"
import { notFound } from "next/navigation"
import { deletePromotion, saveFlashSale } from "@/app/admin/catalog-actions"
import { AdminForm } from "@/components/admin/admin-form"
import { FlashItems } from "@/components/admin/flash-items"
import { Checkbox, Field } from "@/components/admin/form-fields"
import { cardClass } from "@/components/admin/styles"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase, toDateInput } from "@/lib/admin/data"

export default async function FlashSalePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const isNew = id === "nouveau"
  if (!isNew && !/^[0-9a-f-]{36}$/.test(id)) notFound()
  const supabase = requireSupabase()
  const [sale, products] = await Promise.all([
    isNew
      ? { data: null, error: null }
      : supabase.from("flash_sales").select("*, flash_sale_items (product_id, price)").eq("id", id).maybeSingle(),
    supabase.from("products").select("id, name, price, images").order("position"),
  ])
  const error = sale.error ?? products.error
  if (error) throw new Error(`Lecture de la vente impossible : ${error.message}`)
  if (!isNew && !sale.data) notFound()
  const s = sale.data

  return (
    <div className="max-w-2xl">
      <Link href="/admin/promotions" className="text-sm underline">Retour aux promotions</Link>
      <h1 className="mb-4 mt-2 text-xl font-semibold">{s ? s.title : "Nouvelle vente éclair"}</h1>
      <div className={`${cardClass} p-5`}>
        <AdminForm
          action={saveFlashSale.bind(null, isNew ? null : id)}
          onDelete={isNew ? undefined : deletePromotion.bind(null, "vente", id)}
          deleteLabel="Supprimer cette vente"
        >
          <Field label="Nom *" name="title" defaultValue={s?.title} required maxLength={80} hint="Visible seulement par vous." />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Début *" name="starts_at" type="datetime-local" defaultValue={toDateInput(s?.starts_at)} required />
            <Field label="Fin *" name="ends_at" type="datetime-local" defaultValue={toDateInput(s?.ends_at)} required />
          </div>
          <FlashItems products={products.data ?? []} initial={s?.flash_sale_items ?? []} />
          <Checkbox label="Vente activée" name="active" defaultChecked={s?.active ?? true} />
        </AdminForm>
      </div>
    </div>
  )
}
