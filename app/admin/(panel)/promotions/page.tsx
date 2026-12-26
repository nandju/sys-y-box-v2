import { ListRow, ListSection } from "@/components/admin/list"
import { requireAdmin } from "@/lib/admin/auth"
import { formatPeriod, promotionState, requireSupabase } from "@/lib/admin/data"
import { formatPrice } from "@/lib/utils"

export default async function PromotionsPage() {
  await requireAdmin()
  const supabase = requireSupabase()
  const [sales, codes, popups] = await Promise.all([
    supabase
      .from("flash_sales")
      .select("id, title, starts_at, ends_at, active, flash_sale_items (product_id)")
      .order("ends_at", { ascending: false }),
    supabase.from("promo_codes").select("*").order("created_at", { ascending: false }),
    supabase.from("popups").select("id, title, starts_at, ends_at, active").order("created_at", { ascending: false }),
  ])
  const error = sales.error ?? codes.error ?? popups.error
  if (error) throw new Error(`Lecture des promotions impossible : ${error.message}`)

  return (
    <div className="space-y-8">
      <h1 className="sr-only">Promotions</h1>
      <ListSection title="Ventes éclair" createHref="/admin/promotions/vente/nouveau" empty="Aucune vente éclair." count={sales.data?.length}>
        {(sales.data ?? []).map((sale) => (
          <ListRow
            key={sale.id}
            href={`/admin/promotions/vente/${sale.id}`}
            title={sale.title}
            text={`${formatPeriod(sale.starts_at, sale.ends_at)} · ${sale.flash_sale_items.length} produit${sale.flash_sale_items.length > 1 ? "s" : ""}`}
            state={promotionState(sale)}
          />
        ))}
      </ListSection>
      <ListSection title="Codes promo" createHref="/admin/promotions/code/nouveau" empty="Aucun code promo." count={codes.data?.length}>
        {(codes.data ?? []).map((promo) => (
          <ListRow
            key={promo.code}
            href={`/admin/promotions/code/${promo.code}`}
            title={`${promo.code} : -${promo.kind === "percent" ? `${promo.value} %` : formatPrice(promo.value)}`}
            text={`${formatPeriod(promo.starts_at, promo.ends_at)} · utilisé ${promo.uses} fois${promo.max_uses ? ` sur ${promo.max_uses}` : ""}`}
            state={promotionState(promo)}
          />
        ))}
      </ListSection>
      <ListSection title="Pop-up à l'ouverture du site" createHref="/admin/promotions/popup/nouveau" empty="Aucun pop-up." count={popups.data?.length}>
        {(popups.data ?? []).map((popup) => (
          <ListRow
            key={popup.id}
            href={`/admin/promotions/popup/${popup.id}`}
            title={popup.title}
            text={formatPeriod(popup.starts_at, popup.ends_at)}
            state={promotionState(popup)}
          />
        ))}
      </ListSection>
    </div>
  )
}
