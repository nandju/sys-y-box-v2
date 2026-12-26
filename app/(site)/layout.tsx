import type { ReactNode } from "react"
import { CartProvider } from "@/components/boty/cart-context"
import { CatalogProvider } from "@/components/catalog-provider"
import { SettingsProvider } from "@/components/settings-provider"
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
        <CartProvider>{children}</CartProvider>
      </CatalogProvider>
    </SettingsProvider>
  )
}
