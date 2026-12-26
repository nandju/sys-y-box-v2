import Link from "next/link"
import { notFound } from "next/navigation"
import { deleteProduct, saveProduct } from "@/app/admin/catalog-actions"
import { AdminForm } from "@/components/admin/admin-form"
import { Checkbox, Field, Select, TextArea } from "@/components/admin/form-fields"
import { PhotoField } from "@/components/admin/photo-field"
import { cardClass } from "@/components/admin/styles"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"
import sitePhotos from "@/lib/admin/site-photos.json"

export default async function ProductFormPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const id = decodeURIComponent((await params).id)
  const isNew = id === "nouveau"
  const supabase = requireSupabase()
  const [product, categories] = await Promise.all([
    isNew ? { data: null, error: null } : supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id, name").order("position").order("name"),
  ])
  const error = product.error ?? categories.error
  if (error) throw new Error(`Lecture du produit impossible : ${error.message}`)
  if (!isNew && !product.data) notFound()
  const p = product.data

  return (
    <div className="max-w-2xl">
      <Link href="/admin/produits" className="text-sm underline">Retour aux produits</Link>
      <h1 className="mb-4 mt-2 text-xl font-semibold">{p ? p.name : "Nouveau produit"}</h1>
      <div className={`${cardClass} p-5`}>
        <AdminForm
          action={saveProduct.bind(null, isNew ? null : id)}
          onDelete={isNew ? undefined : deleteProduct.bind(null, id)}
          deleteLabel="Supprimer ce produit"
        >
          <Field label="Nom *" name="name" defaultValue={p?.name} required maxLength={120} />
          <PhotoField initial={p?.images ?? []} max={6} sitePhotos={sitePhotos} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Prix (FCFA) *" name="price" inputMode="numeric" defaultValue={p?.price} required />
            <Field
              label="Ancien prix (FCFA)"
              name="original_price"
              inputMode="numeric"
              defaultValue={p?.original_price ?? ""}
              hint="Affiché barré. Laissez vide si aucun."
            />
            <Field
              label="Stock"
              name="stock"
              inputMode="numeric"
              defaultValue={p?.stock ?? ""}
              hint="Laissez vide pour ne pas suivre le stock."
            />
            <Select label="Catégorie *" name="category_id" defaultValue={p?.category_id}>
              {(categories.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </Select>
            <Field
              label="Tailles"
              name="sizes"
              defaultValue={p?.sizes.join(", ") ?? "Standard"}
              hint="Séparées par des virgules : Petit, Moyen, Grand"
            />
            <Field
              label="Étiquette"
              name="badge"
              defaultValue={p?.badge}
              maxLength={30}
              hint="Par exemple : Nouveau, Promo, Meilleure vente"
            />
          </div>
          <input type="hidden" name="initial_stock" value={p?.stock ?? ""} />
          <Field label="Phrase d'accroche" name="tagline" defaultValue={p?.tagline} maxLength={160} />
          <TextArea label="Description courte" name="description" defaultValue={p?.description} />
          <TextArea label="Détails" name="details" defaultValue={p?.details} rows={4} />
          <TextArea label="Utilisation" name="how_to_use" defaultValue={p?.how_to_use} />
          <TextArea label="Composition" name="ingredients" defaultValue={p?.ingredients} />
          <TextArea label="Livraison" name="delivery" defaultValue={p?.delivery} rows={2} />
          <Field
            label="Ordre d'affichage"
            name="position"
            inputMode="numeric"
            defaultValue={p?.position ?? 0}
            hint="Les plus petits numéros s'affichent en premier."
          />
          <Checkbox label="Visible sur le site" name="active" defaultChecked={p?.active ?? true} />
        </AdminForm>
      </div>
    </div>
  )
}
