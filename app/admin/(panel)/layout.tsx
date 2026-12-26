import type { Metadata } from "next"
import type { ReactNode } from "react"
import { LogOut } from "lucide-react"
import { logout } from "@/app/admin/actions"
import { AdminNav } from "@/components/admin/admin-nav"
import { StorageAlert } from "@/components/admin/storage"
import { NewsWatcher } from "@/components/admin/news-watcher"
import { requireAdmin } from "@/lib/admin/auth"
import { getStats } from "@/lib/admin/data"
import { getUsage } from "@/lib/admin/usage"

export const metadata: Metadata = {
  title: "Tableau de bord — Sys’y Box Events",
  robots: { index: false, follow: false },
}

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const email = await requireAdmin()
  const [stats, usage] = await Promise.all([getStats(), getUsage()])

  return (
    <div className="min-h-screen bg-[#F6F2EC] text-[#2B160C]">
      <header className="sticky top-0 z-40 bg-[#572D15] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <p className="font-semibold">Sys’y Box Events</p>
          <div className="flex items-center gap-2">
            <NewsWatcher />
            <form action={logout}>
              <button
                type="submit"
                title={`Se déconnecter (${email})`}
                aria-label="Se déconnecter"
                className="rounded-lg p-2 hover:bg-white/10"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>
        <AdminNav newOrders={stats.new_orders} newRequests={stats.new_requests} />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <StorageAlert gauges={usage?.gauges ?? []} />
        {children}
      </main>
    </div>
  )
}
