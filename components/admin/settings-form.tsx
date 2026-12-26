"use client"

import { useState, useTransition, type FormEvent } from "react"
import { saveSettings, type FormState } from "@/app/admin/actions"
import { buttonClass, inputClass } from "@/components/admin/styles"

export function SettingsForm(props: { whatsapp: string; instagram: string; facebook: string }) {
  const [values, setValues] = useState(props)
  const [state, setState] = useState<FormState>({})
  const [pending, startTransition] = useTransition()

  const bind = (name: keyof typeof values) => ({
    name,
    value: values[name],
    onChange: (e: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: e.target.value }))
      setState({})
    },
    className: inputClass,
  })

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    startTransition(async () => {
      try {
        setState(await saveSettings({}, form))
      } catch {
        setState({ error: "Connexion impossible. Réessayez." })
      }
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block text-sm font-medium">
        Numéro WhatsApp
        <input type="tel" maxLength={40} placeholder="07 08 09 10 11" {...bind("whatsapp")} />
        <span className="mt-1 block font-normal text-[#6B5648]">Laissez vide pour cacher les boutons WhatsApp du site.</span>
      </label>
      <label className="block text-sm font-medium">
        Lien Instagram
        <input type="url" maxLength={300} placeholder="https://www.instagram.com/…" {...bind("instagram")} />
      </label>
      <label className="block text-sm font-medium">
        Lien Facebook
        <input type="url" maxLength={300} placeholder="https://www.facebook.com/…" {...bind("facebook")} />
      </label>
      {state.error && <p role="alert" className="text-sm text-[#AA2D25]">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-[#1F5A2A]">{state.success}</p>}
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  )
}
