import Link from "next/link"
import { ChevronDown, Search } from "lucide-react"
import { EntryActions } from "@/components/admin/entry-actions"
import { cardClass } from "@/components/admin/styles"
import { ContactButtons, Pagination, StatusBadge } from "@/components/admin/ui"
import { requireAdmin } from "@/lib/admin/auth"
import { formatDate, getOrders, getStats, readPage, type Order } from "@/lib/admin/data"
import { isOrderStatus, orderStatuses, type OrderStatus } from "@/lib/admin/status"
import { PLACEHOLDER_IMAGE } from "@/lib/catalog"
import { formatPrice } from "@/lib/utils"

interface Props {
  searchParams: Promise<{ statut?: string | string[]; q?: string | string[]; page?: string | string[] }>
}

export default async function OrdersPage({ searchParams }: Props) {
  await requireAdmin()
  const params = await searchParams
  const status = isOrderStatus(params.statut) ? params.statut : null
  const search = typeof params.q === "string" ? params.q : ""
  const page = readPage(params.page)
  const [stats, { orders, count }] = await Promise.all([getStats(), getOrders(page, status, search)])

  const href = (next: { status?: OrderStatus | null; page?: number }) => {
    const query = new URLSearchParams()
    const nextStatus = next.status === undefined ? status : next.status
    if (nextStatus) query.set("statut", nextStatus)
    if (search) query.set("q", search)
    if (next.page && next.page > 1) query.set("page", String(next.page))
    const text = query.toString()
    return text ? `/admin?${text}` : "/admin"
  }

  const figures = [
    { label: "Nouvelles", value: String(stats.new_orders) },
    { label: "En cours", value: String(stats.in_progress) },
    { label: "Commandes du mois", value: String(stats.month_orders) },
    { label: "Montant du mois", value: formatPrice(stats.month_total) },
  ]
  const filters: { value: OrderStatus | null; label: string }[] = [
    { value: null, label: "Toutes" },
    ...Object.entries(orderStatuses).map(([value, { label }]) => ({ value: value as OrderStatus, label })),
  ]

  return (
    <>
      <h1 className="sr-only">Commandes</h1>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {figures.map(({ label, value }) => (
          <div key={label} className={`${cardClass} p-4`}>
            <dt className="text-sm text-[#6B5648]">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>

      <form action="/admin" className="relative mt-6">
        {status && <input type="hidden" name="statut" value={status} />}
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6B5648]" />
        <input
          type="search"
          name="q"
          key={search}
          defaultValue={search}
          aria-label="Rechercher une commande"
          placeholder="Nom, téléphone ou numéro de commande"
          className="w-full rounded-lg border border-[#D9CFC4] bg-white py-3 pl-11 pr-4 text-base outline-none focus:border-[#C8982C]"
        />
      </form>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {filters.map(({ value, label }) => (
          <Link
            key={label}
            href={href({ status: value })}
            className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm ${
              value === status ? "border-[#572D15] bg-[#572D15] text-white" : "border-[#D9CFC4] bg-white"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <p className={`${cardClass} mt-4 p-10 text-center text-[#6B5648]`}>
          {search || status ? "Aucune commande ne correspond." : "Aucune commande pour le moment."}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {orders.map((order) => <OrderCard key={order.id} order={order} />)}
        </ul>
      )}
      <Pagination page={page} count={count} href={(next) => href({ page: next })} />
    </>
  )
}

function OrderCard({ order }: { order: Order }) {
  const articles = order.items.reduce((sum, item) => sum + item.quantity, 0)
  return (
    <li className={cardClass}>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{order.customer_name}</p>
            <p className="text-sm text-[#6B5648]">{formatDate(order.created_at)}</p>
          </div>
          <div className="text-right">
            <p className="whitespace-nowrap font-semibold tabular-nums">{formatPrice(order.total)}</p>
            <p className="text-sm text-[#6B5648]">{articles} {articles > 1 ? "articles" : "article"}</p>
          </div>
          <StatusBadge status={orderStatuses[order.status]} />
          <ChevronDown className="hidden h-5 w-5 shrink-0 transition-transform group-open:rotate-180 sm:block" />
        </summary>

        <div className="grid gap-6 border-t border-[#E8E0D6] p-4 lg:grid-cols-2">
          <ul className="space-y-3">
            {order.items.map((item) => (
              <li key={`${item.product_id}-${item.size}`} className="flex items-center gap-3">
                <img src={item.image || PLACEHOLDER_IMAGE} alt="" loading="lazy" className="h-14 w-14 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-[#6B5648]">{item.size} · {item.quantity} × {formatPrice(item.price)}</p>
                </div>
                <p className="whitespace-nowrap text-sm font-medium tabular-nums">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <div className="space-y-4">
            <dl className="space-y-2 text-sm">
              <Info label="Commande" value={order.order_number} />
              <Info label="Téléphone" value={order.customer_phone} />
              <Info label="Adresse" value={order.customer_address} />
              {order.discount > 0 && (
                <Info label="Réduction" value={`${formatPrice(order.discount)} (code ${order.promo_code})`} />
              )}
              {order.notes && <Info label="Notes" value={order.notes} />}
            </dl>
            <ContactButtons
              phone={order.customer_phone}
              message={`Bonjour ${order.customer_name}, nous avons bien reçu votre commande ${order.order_number} chez Sys’y Box Events.`}
            />
            <EntryActions
              table="orders"
              id={order.id}
              name={`la commande ${order.order_number}`}
              status={order.status}
              statuses={orderStatuses}
            />
          </div>
        </div>
      </details>
    </li>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-24 shrink-0 text-[#6B5648]">{label}</dt>
      <dd className="min-w-0 whitespace-pre-line break-words font-medium">{value}</dd>
    </div>
  )
}
