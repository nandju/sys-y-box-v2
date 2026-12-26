import Link from "next/link"
import { MessageCircle, Phone } from "lucide-react"
import { PAGE_SIZE } from "@/lib/admin/data"
import { normalizeWhatsapp, whatsappLink } from "@/lib/settings"

export function StatusBadge({ status }: { status: { label: string; className: string } }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}>
      {status.label}
    </span>
  )
}

export function ContactButtons({ phone, message }: { phone: string; message: string }) {
  const whatsapp = whatsappLink(normalizeWhatsapp(phone), message)
  const className =
    "inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#D9CFC4] px-4 py-2.5 text-sm font-medium hover:bg-[#F6F2EC]"
  return (
    <div className="flex gap-2">
      <a href={`tel:${phone}`} className={className}>
        <Phone className="h-4 w-4" /> Appeler
      </a>
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={className}>
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
      )}
    </div>
  )
}

export function Pagination({ page, count, href }: { page: number; count: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE))
  if (pages === 1 && page === 1) return null
  const className = "rounded-lg border border-[#D9CFC4] bg-white px-4 py-2 text-sm hover:bg-[#F6F2EC]"
  return (
    <div className="mt-6 flex items-center justify-center gap-4">
      {page > 1 && <Link href={href(Math.min(page - 1, pages))} className={className}>Précédent</Link>}
      <span className="text-sm">Page {page} sur {pages}</span>
      {page < pages && <Link href={href(page + 1)} className={className}>Suivant</Link>}
    </div>
  )
}
