import Link from "next/link"
import type { ReactNode } from "react"
import { Plus } from "lucide-react"
import { buttonClass, cardClass } from "@/components/admin/styles"
import { StatusBadge } from "@/components/admin/ui"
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
      <Section title="Ventes éclair" kind="vente" empty="Aucune vente éclair." count={sales.data?.length}>
        {(sales.data ?? []).map((sale) => (
          <Row
            key={sale.id}
            href={`/admin/promotions/vente/${sale.id}`}
            title={sale.title}
            text={`${formatPeriod(sale.starts_at, sale.ends_at)} · ${sale.flash_sale_items.length} produit${sale.flash_sale_items.length > 1 ? "s" : ""}`}
            state={promotionState(sale)}
          />
        ))}
      </Section>
      <Section title="Codes promo" kind="code" empty="Aucun code promo." count={codes.data?.length}>
        {(codes.data ?? []).map((promo) => (
          <Row
            key={promo.code}
            href={`/admin/promotions/code/${promo.code}`}
            title={`${promo.code} : -${promo.kind === "percent" ? `${promo.value} %` : formatPrice(promo.value)}`}
            text={`${formatPeriod(promo.starts_at, promo.ends_at)} · utilisé ${promo.uses} fois${promo.max_uses ? ` sur ${promo.max_uses}` : ""}`}
            state={promotionState(promo)}
          />
        ))}
      </Section>
      <Section title="Pop-up à l'ouverture du site" kind="popup" empty="Aucun pop-up." count={popups.data?.length}>
        {(popups.data ?? []).map((popup) => (
          <Row
            key={popup.id}
            href={`/admin/promotions/popup/${popup.id}`}
            title={popup.title}
            text={formatPeriod(popup.starts_at, popup.ends_at)}
            state={promotionState(popup)}
          />
        ))}
      </Section>
    </div>
  )
}

function Section(props: { title: string; kind: string; empty: string; count?: number; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">{props.title}</h2>
        <Link href={`/admin/promotions/${props.kind}/nouveau`} className={buttonClass}>
          <Plus className="h-4 w-4" /> Créer
        </Link>
      </div>
      {props.count ? (
        <ul className="space-y-2">{props.children}</ul>
      ) : (
        <p className={`${cardClass} p-6 text-center text-sm text-[#6B5648]`}>{props.empty}</p>
      )}
    </section>
  )
}

function Row(props: { href: string; title: string; text: string; state: { label: string; className: string } }) {
  return (
    <li>
      <Link href={props.href} className={`${cardClass} flex items-center justify-between gap-3 p-4 hover:border-[#C8982C]`}>
        <div className="min-w-0">
          <p className="break-words font-semibold">{props.title}</p>
          <p className="text-sm text-[#6B5648]">{props.text}</p>
        </div>
        <StatusBadge status={props.state} />
      </Link>
    </li>
  )
}
