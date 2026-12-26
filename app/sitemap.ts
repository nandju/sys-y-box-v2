import type { MetadataRoute } from "next"
import { getCatalog } from "@/lib/get-catalog"
import { getPageLinks } from "@/lib/get-content"
import { siteUrl } from "@/lib/site-url"

export const revalidate = 3600

/** Liste des pages pour Google. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ products }, pages] = await Promise.all([getCatalog(), getPageLinks()])
  return [
    { url: siteUrl },
    { url: `${siteUrl}/shop` },
    ...products.map(({ id }) => ({ url: `${siteUrl}/product/${encodeURIComponent(id)}` })),
    ...pages.map(({ slug }) => ({ url: `${siteUrl}/infos/${slug}` })),
  ]
}
