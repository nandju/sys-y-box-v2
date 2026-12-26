import { EntryActions } from "@/components/admin/entry-actions"
import { cardClass } from "@/components/admin/styles"
import { ContactButtons, Pagination, StatusBadge } from "@/components/admin/ui"
import { requireAdmin } from "@/lib/admin/auth"
import { formatDate, getSpecialRequests, readPage } from "@/lib/admin/data"
import { requestStatuses } from "@/lib/admin/status"
import { QUESTIONS } from "@/lib/special-request"

export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  await requireAdmin()
  const page = readPage((await searchParams).page)
  const { requests, count } = await getSpecialRequests(page)

  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Demandes spéciales</h1>
      {requests.length === 0 ? (
        <p className={`${cardClass} p-10 text-center text-[#6B5648]`}>Aucune demande pour le moment.</p>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {requests.map((request) => (
            <li key={request.id} className={`${cardClass} space-y-4 p-4`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{request.customer_name}</p>
                  <p className="text-sm text-[#6B5648]">{request.customer_phone} · {formatDate(request.created_at)}</p>
                </div>
                <StatusBadge status={requestStatuses[request.status]} />
              </div>
              <dl className="space-y-1.5 text-sm">
                {QUESTIONS.map(({ id, label }) => (
                  <div key={id} className="flex justify-between gap-4">
                    <dt className="text-[#6B5648]">{label}</dt>
                    <dd className="text-right font-medium">{request.answers[id] ?? "Non précisé"}</dd>
                  </div>
                ))}
              </dl>
              <ContactButtons
                phone={request.customer_phone}
                message={`Bonjour ${request.customer_name}, nous avons bien reçu votre demande de commande spéciale chez Sys’y Box Events.`}
              />
              <EntryActions
                table="special_requests"
                id={request.id}
                name={`la demande de ${request.customer_name}`}
                status={request.status}
                statuses={requestStatuses}
              />
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} count={count} href={(next) => `/admin/demandes?page=${next}`} />
    </>
  )
}
