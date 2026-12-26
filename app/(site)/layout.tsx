import type { ReactNode } from "react"
import { CartProvider } from "@/components/boty/cart-context"
import { CatalogProvider } from "@/components/catalog-provider"
import { SettingsProvider } from "@/components/settings-provider"
import { SiteFooter } from "@/components/shop/site-footer"
import { SiteHeader } from "@/components/shop/site-header"
import { getCatalog } from "@/lib/get-catalog"
import { getSettings } from "@/lib/get-settings"

// Le tableau de bord met le site à jour tout de suite. Une modification faite
// directement dans Supabase apparaît en une minute environ.
export const revalidate = 60

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [settings, catalog] = await Promise.all([getSettings(), getCatalog()])

  return (
    <SettingsProvider settings={settings}>
      <CatalogProvider catalog={catalog}>
        <CartProvider>
          <div className="min-h-screen bg-[#F5F1EA] text-[#2B160C]">
            <SiteHeader />
            {children}
            <SiteFooter />
          </div>
        </CartProvider>
      </CatalogProvider>
    </SettingsProvider>
  )
}
