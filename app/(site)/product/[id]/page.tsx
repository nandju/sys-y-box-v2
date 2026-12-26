import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ProductView } from "@/components/boty/product-view"
import { getProductDetails } from "@/lib/get-catalog"

interface Props {
  params: Promise<{ id: string }>
}

// Aucune fiche préparée d'avance : chacune est mise en cache à sa première visite.
export const generateStaticParams = () => []

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductDetails(decodeURIComponent((await params).id))
  if (!product) return {}
  return {
    title: `${product.name} — Sys’y Box Events`,
    description: product.description,
  }
}

export default async function ProductPage({ params }: Props) {
  const id = decodeURIComponent((await params).id)
  const product = await getProductDetails(id)
  if (!product) notFound()
  return <ProductView key={id} productId={id} details={product.details} />
}
