import Link from "next/link"

export default function NotFound() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-24 text-center">
      <h1 className="mb-6 text-2xl font-semibold">Ce produit n’est plus disponible</h1>
      <Link href="/shop" className="inline-block rounded bg-[#572D15] px-6 py-3 text-sm font-semibold text-white">
        Retour à la boutique
      </Link>
    </main>
  )
}
