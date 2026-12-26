import { SettingsForm } from "@/components/admin/settings-form"
import { cardClass } from "@/components/admin/styles"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"

export default async function SettingsPage() {
  await requireAdmin()
  const { data, error } = await requireSupabase()
    .from("site_settings")
    .select("whatsapp_number, instagram_url, facebook_url")
    .eq("id", 1)
    .maybeSingle()
  if (error) throw new Error(`Lecture des réglages impossible : ${error.message}`)

  return (
    <div className="max-w-xl">
      <h1 className="mb-4 text-xl font-semibold">Réglages</h1>
      <div className={`${cardClass} p-5`}>
        <SettingsForm
          whatsapp={data?.whatsapp_number ?? ""}
          instagram={data?.instagram_url ?? ""}
          facebook={data?.facebook_url ?? ""}
        />
      </div>
    </div>
  )
}
