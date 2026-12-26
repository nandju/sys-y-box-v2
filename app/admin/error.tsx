"use client"

import { buttonClass, cardClass } from "@/components/admin/styles"

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div className={`${cardClass} p-8 text-center`}>
      <h1 className="text-lg font-semibold">Impossible de lire la base de données</h1>
      <p className="mt-2 mb-6 text-sm">
        Vérifiez que le projet Supabase est actif et que les scripts SQL ont été lancés.
      </p>
      <button type="button" onClick={reset} className={buttonClass}>Réessayer</button>
    </div>
  )
}
