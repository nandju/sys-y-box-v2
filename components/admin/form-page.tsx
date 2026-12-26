import Link from "next/link"
import type { ReactNode } from "react"
import { cardClass } from "@/components/admin/styles"

/** Cadre commun des formulaires de la rubrique Contenu. */
export function FormPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="max-w-2xl">
      <Link href="/admin/contenu" className="text-sm underline">Retour au contenu</Link>
      <h1 className="mb-4 mt-2 text-xl font-semibold">{title}</h1>
      <div className={`${cardClass} p-5`}>{children}</div>
    </div>
  )
}
