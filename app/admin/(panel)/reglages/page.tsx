import { SettingsForm } from "@/components/admin/settings-form"
import { StorageGauge } from "@/components/admin/storage"
import { StorageActions } from "@/components/admin/storage-actions"
import { cardClass } from "@/components/admin/styles"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"
import { formatSize, getUsage, plans } from "@/lib/admin/usage"

export default async function SettingsPage() {
  await requireAdmin()
  const supabase = requireSupabase()
  const [settings, usage, unused] = await Promise.all([
    supabase.from("site_settings").select("whatsapp_number, instagram_url, facebook_url").eq("id", 1).maybeSingle(),
    getUsage(),
    supabase.rpc("unused_photos"),
  ])
  if (settings.error) throw new Error(`Lecture des réglages impossible : ${settings.error.message}`)
  const unusedPhotos = (unused.data ?? []) as { size: number }[]

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section>
        <h1 className="mb-4 text-xl font-semibold">Réglages</h1>
        <div className={`${cardClass} p-5`}>
          <SettingsForm
            whatsapp={settings.data?.whatsapp_number ?? ""}
            instagram={settings.data?.instagram_url ?? ""}
            facebook={settings.data?.facebook_url ?? ""}
          />
        </div>
      </section>

      <section id="espace" className="scroll-mt-32">
        <h2 className="mb-4 text-xl font-semibold">Espace Supabase</h2>
        <div className={`${cardClass} space-y-6 p-5`}>
          {usage ? (
            <>
              {usage.gauges.map((gauge) => <StorageGauge key={gauge.label} gauge={gauge} />)}
              <StorageActions
                plan={usage.plan}
                plans={Object.entries(plans).map(([id, { label }]) => ({ id, label }))}
                unusedCount={unusedPhotos.length}
                unusedSize={formatSize(unusedPhotos.reduce((sum, { size }) => sum + size, 0))}
              />
              <p className="border-t border-[#E8E0D6] pt-4 text-sm text-[#6B5648]">
                Une alerte apparaît sur toutes les pages à 70 %, puis en rouge à 90 %. Le trafic mensuel (egress) a aussi
                une limite : il se consulte dans Supabase, rubrique Usage.
              </p>
            </>
          ) : (
            <p className="text-sm">
              La mesure est indisponible. Vérifiez que le script 04_contenu.sql a été lancé dans Supabase.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
