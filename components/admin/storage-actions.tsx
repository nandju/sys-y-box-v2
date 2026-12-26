"use client"

import { useState, useTransition } from "react"
import type { FormState } from "@/app/admin/actions"
import { cleanPhotos, savePlan } from "@/app/admin/content-actions"
import { buttonClass, inputClass } from "@/components/admin/styles"

interface Props {
  plan: string
  plans: { id: string; label: string }[]
  unusedCount: number
  unusedSize: string
}

export function StorageActions({ plan, plans, unusedCount, unusedSize }: Props) {
  const [state, setState] = useState<FormState>({})
  const [pending, startTransition] = useTransition()
  const photos = unusedCount > 1 ? "photos inutilisées" : "photo inutilisée"

  const run = (task: () => Promise<FormState>) =>
    startTransition(async () => {
      try {
        setState(await task())
      } catch {
        setState({ error: "Connexion impossible. Réessayez." })
      }
    })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p>{unusedCount > 0 ? `${unusedCount} ${photos} (${unusedSize})` : "Aucune photo inutilisée à supprimer."}</p>
        {unusedCount > 0 && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              window.confirm(`Supprimer ${unusedCount} ${photos} ? Cette action est irréversible.`) && run(cleanPhotos)
            }
            className={buttonClass}
          >
            Libérer de la place
          </button>
        )}
      </div>
      <label className="block text-sm font-medium">
        Abonnement Supabase
        <select
          value={plan}
          disabled={pending}
          onChange={(e) => {
            const next = e.target.value
            run(() => savePlan(next))
          }}
          className={inputClass}
        >
          {plans.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
        <span className="mt-1 block font-normal text-[#6B5648]">
          Ce choix adapte seulement les limites de la jauge. L’abonnement se prend sur le site de Supabase.
        </span>
      </label>
      {state.error && <p role="alert" className="text-sm text-[#AA2D25]">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-[#1F5A2A]">C’est fait.</p>}
    </div>
  )
}
