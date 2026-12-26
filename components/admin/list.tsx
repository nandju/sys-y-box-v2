import Link from "next/link"
import type { ReactNode } from "react"
import { Plus } from "lucide-react"
import { buttonClass, cardClass } from "@/components/admin/styles"
import { StatusBadge } from "@/components/admin/ui"

export function ListSection(props: { title: string; createHref?: string; hint?: string; empty: string; count?: number; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">{props.title}</h2>
        {props.createHref && (
          <Link href={props.createHref} className={buttonClass}>
            <Plus className="h-4 w-4" /> Créer
          </Link>
        )}
      </div>
      {props.hint && <p className="-mt-1 mb-3 text-sm text-[#6B5648]">{props.hint}</p>}
      {props.count ? (
        <ul className="space-y-2">{props.children}</ul>
      ) : (
        <p className={`${cardClass} p-6 text-center text-sm text-[#6B5648]`}>{props.empty}</p>
      )}
    </section>
  )
}

export function ListRow(props: { href: string; title: string; text: string; state?: { label: string; className: string } }) {
  return (
    <li>
      <Link href={props.href} className={`${cardClass} flex items-center justify-between gap-3 p-4 hover:border-[#C8982C]`}>
        <div className="min-w-0">
          <p className="break-words font-semibold">{props.title}</p>
          <p className="text-sm text-[#6B5648]">{props.text}</p>
        </div>
        {props.state && <StatusBadge status={props.state} />}
      </Link>
    </li>
  )
}
