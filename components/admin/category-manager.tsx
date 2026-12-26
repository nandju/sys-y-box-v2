"use client"

import { useState, useTransition } from "react"
import { Trash2 } from "lucide-react"
import type { FormState } from "@/app/admin/actions"
import { deleteCategory, saveCategory } from "@/app/admin/catalog-actions"
import { buttonClass, cardClass, inputClass } from "@/components/admin/styles"
import type { Category } from "@/lib/catalog"

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [state, setState] = useState<FormState>({})
  const [pending, startTransition] = useTransition()

  const run = (task: () => Promise<FormState>, onSuccess?: () => void) =>
    startTransition(async () => {
      try {
        const result = await task()
        setState(result)
        if (!result.error) onSuccess?.()
      } catch {
        setState({ error: "Connexion impossible. Réessayez." })
      }
    })

  return (
    <section className={`${cardClass} max-w-xl p-5`}>
      <h2 className="mb-3 font-semibold">Catégories</h2>
      <div className="space-y-2">
        {[...categories, null].map((category) => (
          <form
            key={category ? `${category.id}-${category.name}` : `new-${categories.length}`}
            onSubmit={(e) => {
              e.preventDefault()
              const element = e.currentTarget
              const form = new FormData(element)
              run(() => saveCategory(category?.id ?? null, form), () => category || element.reset())
            }}
            className="flex items-end gap-2"
          >
            <input
              name="name"
              required
              maxLength={40}
              defaultValue={category?.name}
              placeholder="Nouvelle catégorie"
              aria-label={category ? `Nom de la catégorie ${category.name}` : "Nouvelle catégorie"}
              className={inputClass}
            />
            <button type="submit" disabled={pending} className={buttonClass}>{category ? "Renommer" : "Ajouter"}</button>
            {category && (
              <button
                type="button"
                disabled={pending}
                aria-label={`Supprimer la catégorie ${category.name}`}
                onClick={() =>
                  window.confirm(`Supprimer la catégorie ${category.name} ?`) && run(() => deleteCategory(category.id))
                }
                className="rounded-lg border border-[#D9CFC4] p-3 text-[#AA2D25] disabled:opacity-60"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            )}
          </form>
        ))}
      </div>
      {state.error && <p role="alert" className="mt-3 text-sm text-[#AA2D25]">{state.error}</p>}
      {state.success && <p role="status" className="mt-3 text-sm text-[#1F5A2A]">{state.success}</p>}
    </section>
  )
}
