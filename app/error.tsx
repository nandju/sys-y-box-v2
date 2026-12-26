"use client"

export default function SiteError({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-serif text-3xl">La boutique est momentanément indisponible</h1>
      <p>Merci de réessayer dans quelques instants.</p>
      <button type="button" onClick={reset} className="rounded-full bg-primary px-8 py-3 text-primary-foreground">
        Réessayer
      </button>
    </main>
  )
}
