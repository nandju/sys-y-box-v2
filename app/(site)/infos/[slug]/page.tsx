import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getPage } from "@/lib/get-content"

interface Props {
  params: Promise<{ slug: string }>
}

export const generateStaticParams = () => []

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug)
  return page ? { title: `${page.title} — Sys’y Box Events` } : {}
}

export default async function InfoPage({ params }: Props) {
  const page = await getPage((await params).slug)
  if (!page) notFound()

  return (
    <main className="mx-auto max-w-3xl px-2 py-3 sm:px-4 sm:py-4">
      <nav aria-label="Fil d’Ariane" className="mb-3 px-1 text-sm text-[#6B5648]">
        <Link href="/" className="hover:underline">Accueil</Link> / {page.title}
      </nav>
      <article className="space-y-4 rounded bg-white p-5 sm:p-8">
        <h1 className="text-2xl font-bold">{page.title}</h1>
        {/* Une ligne qui commence par # devient un sous-titre. */}
        {page.body.split(/\n\s*\n|\n(?=#)|(?<=^#.*)\n/m).map((block, index) =>
          block.startsWith("#") ? (
            <h2 key={index} className="pt-3 text-lg font-semibold">{block.replace(/^#+\s*/, "")}</h2>
          ) : (
            block.trim() && <p key={index} className="whitespace-pre-line break-words leading-relaxed">{block.trim()}</p>
          ),
        )}
      </article>
    </main>
  )
}
