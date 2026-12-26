"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export function AdminNav({ newOrders, newRequests }: { newOrders: number; newRequests: number }) {
  const pathname = usePathname()
  const links = [
    { href: "/admin", label: "Commandes", count: newOrders },
    { href: "/admin/demandes", label: "Demandes", count: newRequests },
    { href: "/admin/produits", label: "Produits", count: 0 },
    { href: "/admin/promotions", label: "Promotions", count: 0 },
    { href: "/admin/contenu", label: "Contenu", count: 0 },
    { href: "/admin/reglages", label: "Réglages", count: 0 },
  ]

  return (
    <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2" aria-label="Tableau de bord">
      {links.map(({ href, label, count }) => {
        const isCurrent = pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`))
        return (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent ? "page" : undefined}
          className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${
            isCurrent ? "border-[#EABC3D] font-medium" : "border-transparent text-white/75 hover:text-white"
          }`}
        >
          {label}
          {count > 0 && (
            <span className="rounded-full bg-[#EABC3D] px-2 text-xs font-semibold leading-5 text-[#2B160C]">{count}</span>
          )}
        </Link>
        )
      })}
    </nav>
  )
}
