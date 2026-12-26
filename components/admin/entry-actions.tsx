"use client"

import { useState, useTransition } from "react"
import { Trash2 } from "lucide-react"
import { deleteEntry, updateStatus, type FormState } from "@/app/admin/actions"

interface Props {
  table: "orders" | "special_requests"
  id: string
  name: string
  status: string
  statuses: Record<string, { label: string }>
}

export function EntryActions({ table, id, name, status, statuses }: Props) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")

  const run = (action: () => Promise<FormState>) =>
    startTransition(async () => {
      try {
        setError((await action()).error ?? "")
      } catch {
        setError("Connexion impossible. Réessayez.")
      }
    })

  return (
    <div>
      <div className="flex items-end gap-2">
        <label className="flex-1 text-sm font-medium">
          Statut
          <select
            value={status}
            disabled={pending}
            onChange={(e) => {
              const next = e.target.value
              run(() => updateStatus(table, id, next))
            }}
            className="mt-1 w-full rounded-lg border border-[#D9CFC4] bg-white px-3 py-2.5 text-base font-normal disabled:opacity-60"
          >
            {Object.entries(statuses).map(([value, { label }]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm(`Supprimer définitivement ${name} ? Cette action est irréversible.`)) {
              run(() => deleteEntry(table, id))
            }
          }}
          aria-label={`Supprimer ${name}`}
          className="rounded-lg border border-[#D9CFC4] p-3 text-[#AA2D25] hover:bg-[#AA2D25]/5 disabled:opacity-60"
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-[#AA2D25]">{error}</p>}
    </div>
  )
}
