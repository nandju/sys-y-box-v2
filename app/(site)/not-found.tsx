import Link from "next/link"
import { Footer } from "@/components/boty/footer"
import { Header } from "@/components/boty/header"

export default function NotFound() {
  return (
    <main className="min-h-screen">
      <Header />
      <div className="px-6 pb-20 pt-36 text-center">
        <h1 className="mb-4 font-serif text-4xl">Ce produit n’est plus disponible</h1>
        <Link href="/shop" className="underline">Retour à la boutique</Link>
      </div>
      <Footer />
    </main>
  )
}
