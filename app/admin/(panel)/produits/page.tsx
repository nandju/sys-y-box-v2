import Link from "next/link"
import { Plus } from "lucide-react"
import { CategoryManager } from "@/components/admin/category-manager"
import { buttonClass, cardClass } from "@/components/admin/styles"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"
import { PLACEHOLDER_IMAGE } from "@/lib/catalog"
import { formatPrice } from "@/lib/utils"

export default async function ProductsPage() {
  await requireAdmin()
  const supabase = requireSupabase()
  const [products, categories] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, price, original_price, images, stock, active, category_id")
      .order("position")
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("id, name").order("position").order("name"),
  ])
  const error = products.error ?? categories.error
  if (error) throw new Error(`Lecture des produits impossible : ${error.message}`)

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Produits</h1>
        <Link href="/admin/produits/nouveau" className={buttonClass}>
          <Plus className="h-4 w-4" /> Ajouter
        </Link>
      </div>

      {(categories.data ?? []).map((category) => {
        const list = (products.data ?? []).filter((product) => product.category_id === category.id)
        if (list.length === 0) return null
        return (
          <section key={category.id} className="mb-6">
            <h2 className="mb-2 text-sm font-medium text-[#6B5648]">{category.name}</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {list.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/admin/produits/${encodeURIComponent(product.id)}`}
                    className={`${cardClass} flex items-center gap-3 p-3 hover:border-[#C8982C] ${product.active ? "" : "opacity-60"}`}
                  >
                    <img
                      src={product.images[0] ?? PLACEHOLDER_IMAGE}
                      alt=""
                      loading="lazy"
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{product.name}</p>
                      <p className="text-sm tabular-nums">{formatPrice(product.price)}</p>
                    </div>
                    <p className={`text-right text-sm ${product.stock === 0 ? "font-medium text-[#AA2D25]" : "text-[#6B5648]"}`}>
                      {!product.active
                        ? "Masqué"
                        : product.stock === null
                          ? "Stock non suivi"
                          : product.stock === 0
                            ? "Épuisé"
                            : `${product.stock} en stock`}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {products.data?.length === 0 && (
        <p className={`${cardClass} mb-6 p-10 text-center text-[#6B5648]`}>Aucun produit pour le moment.</p>
      )}

      <CategoryManager categories={categories.data ?? []} />
    </>
  )
}
