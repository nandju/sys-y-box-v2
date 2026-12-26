"use client"

import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import type { FormState } from "@/app/admin/actions"
import { buttonClass } from "@/components/admin/styles"

interface Props {
  action: (form: FormData) => Promise<FormState>
  /** Absent pour une création. */
  onDelete?: () => Promise<FormState>
  deleteLabel?: string
  children: ReactNode
}

/** Formulaire du tableau de bord : garde la saisie en cas d'erreur. */
export function AdminForm({ action, onDelete, deleteLabel = "Supprimer", children }: Props) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [state, setState] = useState<FormState>({})
  const [pending, startTransition] = useTransition()

  const run = (task: () => Promise<FormState>) =>
    startTransition(async () => {
      try {
        const result = await task()
        setState(result)
        if (result.redirectTo && !result.error) router.push(result.redirectTo)
      } catch {
        setState({ error: "Connexion impossible. Réessayez." })
      }
    })

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (formRef.current?.querySelector("[data-uploading=true]")) {
      setState({ error: "Attendez la fin de l'envoi des photos." })
      return
    }
    const form = new FormData(e.currentTarget)
    run(() => action(form))
  }

  return (
    <form ref={formRef} onSubmit={submit} onChange={() => setState({})} className="space-y-5">
      {children}
      {state.error && <p role="alert" className="text-sm font-medium text-[#AA2D25]">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-[#1F5A2A]">{state.success}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
        {onDelete && (
          <button
            type="button"
            disabled={pending}
            onClick={() => window.confirm(`${deleteLabel} ? Cette action est irréversible.`) && run(onDelete)}
            className="rounded-lg px-4 py-2.5 text-sm font-medium text-[#AA2D25] hover:bg-[#AA2D25]/5 disabled:opacity-60"
          >
            {deleteLabel}
          </button>
        )}
      </div>
    </form>
  )
}
