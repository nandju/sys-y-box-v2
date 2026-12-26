import { ListRow, ListSection } from "@/components/admin/list"
import { requireAdmin } from "@/lib/admin/auth"
import { requireSupabase } from "@/lib/admin/data"

const visible = { label: "Visible", className: "bg-[#D3EBD6] text-[#1F5A2A]" }
const hidden = { label: "Masqué", className: "bg-[#E7E2DE] text-[#5F544C]" }

export default async function ContentPage() {
  await requireAdmin()
  const supabase = requireSupabase()
  const [banners, reviews, pages] = await Promise.all([
    supabase.from("banners").select("id, title, message, active").order("position").order("created_at", { ascending: false }),
    supabase.from("reviews").select("id, name, message, active").order("created_at", { ascending: false }),
    supabase.from("pages").select("slug, title, body, active").order("position"),
  ])
  const error = banners.error ?? reviews.error ?? pages.error
  if (error) throw new Error(`Lecture du contenu impossible : ${error.message}`)

  return (
    <div className="space-y-8">
      <h1 className="sr-only">Contenu du site</h1>
      <ListSection title="Textes" empty="" count={1}>
        <ListRow
          href="/admin/contenu/textes"
          title="Textes du site"
          text="Bandeau, coordonnées, messages de commande, présentation, titre pour Google"
        />
      </ListSection>
      <ListSection
        title="Bannières de l'accueil"
        createHref="/admin/contenu/banniere/nouveau"
        hint="Sans bannière visible, le site en crée lui-même à partir de vos catégories et promotions."
        empty="Aucune bannière."
        count={banners.data?.length}
      >
        {(banners.data ?? []).map((banner) => (
          <ListRow
            key={banner.id}
            href={`/admin/contenu/banniere/${banner.id}`}
            title={banner.title}
            text={banner.message}
            state={banner.active ? visible : hidden}
          />
        ))}
      </ListSection>
      <ListSection
        title="Avis clients"
        createHref="/admin/contenu/avis/nouveau"
        hint="Recopiez uniquement de vrais avis, avec l'accord du client."
        empty="Aucun avis : la rubrique est cachée sur le site."
        count={reviews.data?.length}
      >
        {(reviews.data ?? []).map((review) => (
          <ListRow
            key={review.id}
            href={`/admin/contenu/avis/${review.id}`}
            title={review.name}
            text={review.message.length > 90 ? `${review.message.slice(0, 90)}…` : review.message}
            state={review.active ? visible : hidden}
          />
        ))}
      </ListSection>
      <ListSection
        title="Pages d'information"
        hint="Une page publiée apparaît en bas du site."
        empty="Aucune page."
        count={pages.data?.length}
      >
        {(pages.data ?? []).map((page) => (
          <ListRow
            key={page.slug}
            href={`/admin/contenu/page/${page.slug}`}
            title={page.title}
            text={page.body ? `/infos/${page.slug}` : "À remplir"}
            state={page.active && page.body ? visible : hidden}
          />
        ))}
      </ListSection>
    </div>
  )
}
